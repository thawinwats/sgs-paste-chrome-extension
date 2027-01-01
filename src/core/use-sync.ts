import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { type Edits, isClear, keepOld, makePlan, onlyEmpty, type Plan, type Ready } from "./plan";
import { getWay, type Way } from "./settings";
import type { CheckResult, PageRead, Task } from "./types";

/** Why pressing the button did not do what the teacher expected. */
export type Notice = "changed" | "not-all" | "same-copy" | "still";
export type State =
  | { step: "reading" | "blocked" | "no-clipboard" | "next" }
  | { step: "showing"; slow?: boolean }
  | { step: "plan"; plan: Plan; notice?: Notice }
  | { step: "saving"; plan: Ready; slow?: boolean }
  | { step: "checked"; plan: Ready; wrong: string[] }
  | { step: "unsure"; why: "changed" | "slow"; tried: Ready };

/** These screens ask the teacher to change SGS or to copy again, and either can be the answer. */
const EITHER = ["columns", "wrong-class"];

/** What has to survive when SGS loads the page again under the layout on the table. `go` is for scores that go in without a look. */
export type Job = { copied: string; plan?: Ready; go?: boolean };

/** How a layout reaches the SGS page. */
export type SgsPage = {
  /** Fails when the browser does not let us read it. */
  clipboard(): Promise<string>;
  read(): Promise<PageRead | null>;
  fill(tasks: Task[]): Promise<boolean>;
  check(tasks: Task[]): Promise<CheckResult | null>;
  showAll(total: number): Promise<boolean>;
  keep(job: Job | null): Promise<void>;
  /** Calls back when the SGS page has loaded again, or another tab is in front. */
  onLoad?(back: () => void): () => void;
  /** Calls back when the teacher presses our icon again. */
  onIcon?(back: () => void): () => void;
};

/** After this long, say that SGS is slow and that nothing is wrong yet. */
const SLOW = 10_000;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function useSync(page: SgsPage, job: Job | null = null) {
  const [state, setState] = useState<State>({ step: "reading" });
  const copied = useRef(job?.copied ?? "");
  const edits = useRef<Edits>({});
  const seen = useRef<PageRead | null>(null);
  /** Goes up each time the page and the scores are read, but not when the teacher types in our list. */
  const [batch, setBatch] = useState(0);
  /** SGS was asked to show every student for these scores. Asked by itself only once, so that it cannot go round and round. */
  const asked = useRef(false);
  /** The scores may go in without a look, once every student is there. */
  const going = useRef(false);
  const now = useRef(state);
  /** Each run gets a number, so that an older one cannot answer after a newer one. */
  const run = useRef(0);
  const show = useCallback((next: State) => {
    now.current = next;
    setState(next);
  }, []);

  const plan = useCallback(async (): Promise<Plan | null> => {
    const read = await page.read();
    seen.current = read;
    return read && makePlan(read, copied.current, edits.current);
  }, [page]);

  /** Waits for SGS to load the page again, then compares every box. */
  const verify = useCallback(
    async (ready: Ready) => {
      const mine = ++run.current;
      let check: CheckResult | null = null;
      const start = Date.now();
      while (Date.now() < start + 60_000) {
        // This fails for a moment while SGS loads the page.
        check = await page.check(ready.tasks);
        if (mine !== run.current) return;
        if (check && check.status !== "waiting") break;
        if (Date.now() > start + SLOW && !("slow" in now.current)) show({ step: "saving", plan: ready, slow: true });
        await wait(250);
      }
      // Until the check has an answer the bar has to come back after SGS loads, so its job is kept.
      if (check?.status === "checked") {
        await page.keep(null);
        show({ step: "checked", plan: ready, wrong: check.wrong });
      } else show({ step: "unsure", why: check?.status === "changed" ? "changed" : "slow", tried: ready });
    },
    [page, show],
  );

  const save = useCallback(
    async (ready: Ready) => {
      run.current++;
      show({ step: "saving", plan: ready });
      await page.keep({ copied: copied.current, plan: ready });
      if (await page.fill(ready.tasks)) return verify(ready).then(() => true);
      // The page changed since it was read, and nothing was written.
      await page.keep(null);
      return false;
    },
    [page, verify, show],
  );

  /** Reads the page again, with the scores that were copied. `go` puts them in at once when nothing needs an answer. */
  const again = useCallback(
    async (notice?: Notice, go = false) => {
      const mine = ++run.current;
      going.current = go;
      const next = await plan();
      if (mine !== run.current) return;
      // A plan that can go ahead needs no word about a check, unless something else happened.
      if (notice === "still" && next?.status === "ready") notice = undefined;
      if (go && next && isClear(next)) {
        if (await save(next)) return;
        return again("changed");
      }
      if (mine !== run.current) return;
      setBatch((count) => count + 1);
      show(next ? { step: "plan", plan: next, notice } : { step: "blocked" });
    },
    [plan, save, show],
  );

  /** `asked` is false when only the icon was pressed, which can mean that the teacher just wants to look. */
  const read = useCallback(async (pressed = true) => {
    const { current } = now;
    const status = current.step === "plan" ? current.plan.status : "";
    // These ask the teacher to change something in SGS, so the same scores are expected.
    const sgsWasWrong = !["checked", "next"].includes(current.step) && (!status || ["no-class", "no-save-button", "other"].includes(status));
    const mine = ++run.current;
    show({ step: "reading" });
    let text = await page.clipboard().catch(() => null);
    // Long enough to see that something happened.
    if (current.step !== "reading") await wait(250);
    if (mine !== run.current) return;
    if (copied.current && ((text === null && !pressed) || (text !== null && EITHER.includes(status) && !/[\d๐-๙]/.test(text)))) text = copied.current;
    if (text === null) return show({ step: "no-clipboard" });
    const isSame = text !== "" && text === copied.current && !sgsWasWrong;
    if (text !== copied.current) edits.current = {};
    copied.current = text;
    asked.current = false;
    await page.keep(null);
    const go = !isSame && (await getWay()) === "now";
    await again(pressed && isSame ? (EITHER.includes(status) ? "still" : "same-copy") : undefined, go);
  }, [page, again, show]);

  const fill = useCallback(async (keepsOld = false) => {
    let ready = now.current.step === "plan" ? now.current.plan : null;
    if (now.current.step === "checked") {
      // Fill what SGS missed. The page has loaded since, so work out again what is still different.
      const next = await plan();
      if (next?.status !== "ready" || !next.tasks.length) return again();
      ready = keepOld(next, now.current.plan);
    } else if (keepsOld && ready?.status === "ready") ready = onlyEmpty(ready);
    if (ready?.status !== "ready" || !ready.tasks.length) return;
    if (!(await save(ready))) await again("changed");
  }, [plan, again, save]);

  /** Reads the page again after the teacher asked for it, and says so when nothing has changed. */
  const recheck = useCallback(async () => {
    const { current } = now;
    const mine = ++run.current;
    show({ step: "reading" });
    await wait(250);
    if (mine === run.current) await (current.step === "unsure" ? verify(current.tried) : again("still"));
  }, [again, verify, show]);

  /** `byItself` is when no one pressed the button. */
  const showAll = useCallback(async (byItself = false) => {
    const { plan: open, notice } = now.current.step === "plan" ? now.current : { plan: null, notice: undefined };
    if (open?.status !== "few" && open?.status !== "ready") return;
    const [shown, total] = open.status === "few" ? [open.shown, open.total] : [open.rows.length, open.rows.length + open.more];
    const mine = ++run.current;
    asked.current = true;
    show({ step: "showing" });
    const go = byItself ? going.current : (await getWay()) === "now";
    await page.keep({ copied: copied.current, go });
    if (await page.showAll(total)) {
      const start = Date.now();
      while (Date.now() < start + 30_000) {
        await wait(300);
        if (Date.now() > start + SLOW && !("slow" in now.current)) show({ step: "showing", slow: true });
        const read = await page.read();
        if (mine !== run.current) return;
        if (read?.status === "ok" && read.students.length > shown) {
          await page.keep(null);
          return again(byItself ? notice : undefined, go);
        }
      }
    }
    await page.keep(null);
    await again("not-all");
  }, [page, again, show]);

  // Showing every student changes no score, so it needs no press. Scores typed in SGS but not saved could get lost, so then we ask.
  useLayoutEffect(() => {
    if (state.step !== "plan" || state.plan.status !== "few" || asked.current) return;
    const typed = seen.current?.status === "ok" && seen.current.students.some(({ boxes }) => boxes.some(({ value, saved }) => value !== saved));
    if (!typed) void showAll(true);
  }, [state, showAll]);

  /** The teacher typed another score in our list. */
  const edit = useCallback((key: string, value: string) => {
    if (now.current.step !== "plan" || !seen.current) return;
    edits.current = { ...edits.current, [key]: value };
    show({ step: "plan", plan: makePlan(seen.current, copied.current, edits.current) });
  }, [show]);

  const [way, setWay] = useState<Way>("check");
  useEffect(() => {
    void getWay().then(setWay);
    const changed = ({ way }: { [key: string]: chrome.storage.StorageChange }) => way && setWay(way.newValue === "now" ? "now" : "check");
    chrome.storage.local.onChanged.addListener(changed);
    return () => chrome.storage.local.onChanged.removeListener(changed);
  }, []);

  useEffect(() => {
    if (job?.plan) {
      show({ step: "saving", plan: job.plan });
      void verify(job.plan);
    } else if (job) void page.keep(null).then(() => again(undefined, job.go));
    else void read();
    const stop = page.onLoad?.(() => {
      const { current } = now;
      if (current.step === "plan" || current.step === "blocked") void again();
      // Saving itself loads the page once more, so start over only when another class is open now.
      else if (current.step === "checked") void page.check(current.plan.tasks).then((check) => {
          // Another class is open now, and the last scores were not for this one.
          if (check?.status === "changed" && now.current === current) show({ step: "next" });
        });
    });
    const stopIcon = page.onIcon?.(() => {
      if (!["reading", "saving", "showing"].includes(now.current.step)) void read(false);
    });
    return () => {
      run.current++;
      stop?.();
      stopIcon?.();
    };
    // Only once: the page and the job do not change while a layout is open.
  }, []);

  const press = useCallback(
    /** `keepsOld` fills only the boxes that are empty now. */
    (does: "read" | "fill" | "again" | "show-all" | "next", keepsOld = false) =>
      void { read: () => read(), next: () => read(), again: recheck, fill: () => fill(keepsOld), "show-all": showAll }[does](),
    [read, recheck, fill, showAll],
  );
  return { state, press, way, edit, batch };
}
