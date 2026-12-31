import { useCallback, useEffect, useRef, useState } from "preact/hooks";
import { makePlan, type Plan } from "./plan";
import type { CheckResult, PageRead, Task } from "./types";

export type Ready = Extract<Plan, { status: "ready" }>;
export type State =
  | { step: "reading" | "blocked" | "showing" }
  | { step: "plan"; plan: Plan }
  | { step: "saving" | "filled"; plan: Ready }
  | { step: "checked"; plan: Ready; wrong: string[] }
  | { step: "unsure"; why: "changed" | "slow" };

/** What has to survive when SGS loads the page again under the layout on the table. */
export type Job = { copied: string; plan?: Ready };

/** How a layout reaches the SGS page. */
export type SgsPage = {
  clipboard(): Promise<string>;
  read(): Promise<PageRead | null>;
  fill(tasks: Task[], save: boolean): Promise<boolean>;
  check(tasks: Task[]): Promise<CheckResult | null>;
  showAll(total: number): Promise<boolean>;
  keep(job: Job | null): Promise<void>;
  /** Calls back when the SGS page has loaded again, or another tab is in front. */
  onLoad?(back: () => void): () => void;
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function useSync(page: SgsPage, job: Job | null = null) {
  const [state, setState] = useState<State>({ step: "reading" });
  const copied = useRef(job?.copied ?? "");
  const now = useRef(state);
  /** Each run gets a number, so that an older one cannot answer after a newer one. */
  const run = useRef(0);
  const show = useCallback((next: State) => {
    now.current = next;
    setState(next);
  }, []);

  const plan = useCallback(async (): Promise<Plan | null> => {
    const read = await page.read();
    return read && makePlan(read, copied.current);
  }, [page]);

  /** Reads the page again, with the scores that were copied. */
  const again = useCallback(async () => {
    const mine = ++run.current;
    const next = await plan();
    if (mine === run.current) show(next ? { step: "plan", plan: next } : { step: "blocked" });
  }, [plan, show]);

  const read = useCallback(async () => {
    copied.current = await page.clipboard().catch(() => "");
    await page.keep(null);
    await again();
  }, [page, again]);

  /** Waits for SGS to load the page again, then compares every box. */
  const verify = useCallback(
    async (ready: Ready) => {
      const mine = ++run.current;
      let check: CheckResult | null = null;
      for (const end = Date.now() + 60_000; Date.now() < end; ) {
        // This fails for a moment while SGS loads the page.
        check = await page.check(ready.tasks);
        if (mine !== run.current) return;
        if (check && check.status !== "waiting") break;
        await wait(250);
      }
      await page.keep(null);
      if (check?.status === "checked") show({ step: "checked", plan: ready, wrong: check.wrong });
      else show({ step: "unsure", why: check?.status === "changed" ? "changed" : "slow" });
    },
    [page, show],
  );

  /**
   * On the traits and reading pages the teacher presses Save, whenever that is. The scores can be
   * checked once the page they were typed into is gone. Until then they are not saved, so never give up.
   */
  const watch = useCallback(
    async (ready: Ready) => {
      const mine = ++run.current;
      show({ step: "filled", plan: ready });
      for (;;) {
        await wait(1000);
        if (mine !== run.current) return;
        const check = await page.check(ready.tasks);
        if (mine !== run.current) return;
        if (!check || check.status === "waiting") continue;
        await page.keep(null);
        return show(check.status === "checked" ? { step: "checked", plan: ready, wrong: check.wrong } : { step: "unsure", why: "changed" });
      }
    },
    [page, show],
  );

  const fill = useCallback(async () => {
    run.current++;
    let ready = now.current.step === "plan" ? now.current.plan : null;
    if (now.current.step === "checked") {
      // Fill what SGS missed. The page has loaded since, so work out again what is still different.
      const next = await plan();
      if (next?.status !== "ready" || !next.tasks.length) return show(next ? { step: "plan", plan: next } : { step: "blocked" });
      ready = next;
    }
    if (ready?.status !== "ready") return;
    const save = !ready.kind;
    show({ step: "saving", plan: ready });
    await page.keep({ copied: copied.current, plan: ready });
    if (!(await page.fill(ready.tasks, save))) {
      // The page changed since it was read, and nothing was written.
      await page.keep(null);
      return again();
    }
    await (save ? verify(ready) : watch(ready));
  }, [page, plan, again, verify, watch, show]);

  const showAll = useCallback(async () => {
    if (now.current.step !== "plan" || now.current.plan.status !== "few") return;
    const { shown, total } = now.current.plan;
    const mine = ++run.current;
    show({ step: "showing" });
    await page.keep({ copied: copied.current });
    if (await page.showAll(total)) {
      for (const end = Date.now() + 30_000; Date.now() < end; ) {
        await wait(300);
        const read = await page.read();
        if (mine !== run.current) return;
        if (read?.status === "ok" && read.students.length > shown) break;
      }
    }
    await page.keep(null);
    await again();
  }, [page, again, show]);

  useEffect(() => {
    if (job?.plan?.kind) void watch(job.plan);
    else if (job?.plan) {
      show({ step: "saving", plan: job.plan });
      void verify(job.plan);
    } else if (job) void page.keep(null).then(again);
    else void read();
    const stop = page.onLoad?.(() => {
      const { current } = now;
      if (current.step === "plan" || current.step === "blocked") void again();
      // Saving itself loads the page once more, so start over only when another class is open now.
      else if (current.step === "checked") void page.check(current.plan.tasks).then((check) => (check?.status === "changed" ? again() : undefined));
    });
    return () => {
      run.current++;
      stop?.();
    };
    // Only once: the page and the job do not change while a layout is open.
  }, []);

  const press = useCallback(
    (does: "read" | "fill" | "again" | "show-all" | "next") =>
      void { read, next: read, again, fill, "show-all": showAll }[does](),
    [read, again, fill, showAll],
  );
  return { state, press };
}
