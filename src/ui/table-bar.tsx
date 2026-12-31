import { useCallback, useEffect, useRef, useState } from "preact/hooks";
import { say } from "../core/say";
import { type Job, type SgsPage, useSync } from "../core/use-sync";
import { copyFrom } from "../page/clipboard";
import { ask } from "../page/from-table";
import { Brand, Confirm, CopyOld, isBusy, MainButton, needsConfirm, SecondButton, Settings, Status, useConfirmReset } from "./parts";
import { Example, Roster } from "./roster";
import { ScoreMarks } from "./score-marks";

/** Shows the box in the part of the page that the bar leaves free. */
function jump(id: string) {
  const box = document.getElementById(id);
  if (!box) return;
  const bar = document.querySelector("sgs-quicksync")?.shadowRoot?.querySelector<HTMLElement>(".bar");
  box.style.scrollMarginBottom = `${(bar?.offsetHeight ?? 0) + 24}px`;
  box.scrollIntoView({ block: "center", inline: "nearest" });
}

export function TableBar({ page, job, onClose }: { page: SgsPage; job: Job | null; onClose: () => void }) {
  const { state, press } = useSync(page, job);
  const [sure, setSure] = useState(false);
  const bar = useRef<HTMLElement>(null);
  const [leaving, setLeaving] = useState(false);
  const words = say(state, "table");
  const confirm = needsConfirm(state);
  useConfirmReset(state, setSure);

  const busy = isBusy(state);
  const ready = state.step === "plan" && state.plan.status === "ready" && state.plan.tasks.length > 0;
  const unsaved = state.step === "filled";
  useEffect(() => setLeaving(false), [unsaved]);
  const close = useCallback(async () => {
    // Closing takes away the reminder to save, so ask once.
    if (unsaved && !leaving) return setLeaving(true);
    await page.keep(null);
    onClose();
  }, [page, onClose, unsaved, leaving]);

  // The bar comes last on the SGS page, so bring the keyboard to it. Reading the copied scores takes it away.
  const reading = state.step === "reading";
  useEffect(() => {
    const root = bar.current?.getRootNode() as ShadowRoot | undefined;
    if (!reading && !root?.activeElement) bar.current?.focus({ preventScroll: true });
  }, [reading]);

  // Bring the first score that needs the teacher into view.
  const first = state.step === "checked" ? state.wrong[0] : state.step === "plan" && state.plan.status === "bad" ? state.plan.problems[0].id : "";
  useEffect(() => {
    if (first) jump(first);
  }, [first]);

  return (
    <>
      <ScoreMarks state={state} />
      <section class="bar" aria-label="SGS QuickSync" tabIndex={-1} ref={bar} onKeyDown={({ key }) => key === "Escape" && !busy && (leaving ? setLeaving(false) : void close())}>
        <header class="hd">
          <Brand />
        </header>
        <Status {...words} {...(leaving && { title: "คะแนนยังไม่ได้บันทึก ปิดแถบนี้หรือไม่" })} jump={jump} />
        {/* The scores are drawn over the page, where a screen reader cannot find them. */}
        <div class="sr">
          <Roster state={state} hidden />
        </div>
        {state.step === "plan" && state.plan.status === "empty" && <Example />}
        {confirm && <Confirm state={state} on={sure} set={setSure} />}
        <CopyOld state={state} copy={(text) => copyFrom(bar.current?.getRootNode() as ShadowRoot, text)} />
        <SecondButton second={words.second} press={press} />
        {!busy && (
          <button type="button" class="out" data-testid="close" onClick={() => void close()}>
            {leaving ? "ปิดเลย" : ready ? "ยกเลิก" : "ปิด"}
          </button>
        )}
        {leaving ? (
          <button type="button" class="main" data-testid="stay" onClick={() => setLeaving(false)}>
            อยู่ต่อ
          </button>
        ) : (
          <MainButton key="main" state={state} action={words.action} off={confirm && !sure} press={press} />
        )}
        <Settings busy={busy} onOpen={() => void ask({ ask: "settings" })} />
      </section>
    </>
  );
}
