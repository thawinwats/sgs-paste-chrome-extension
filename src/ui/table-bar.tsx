import { useCallback, useEffect, useRef } from "preact/hooks";
import { peopleIn, say } from "../core/say";
import { type Job, type SgsPage, useSync } from "../core/use-sync";
import { copyFrom } from "../page/clipboard";
import { ask } from "../page/from-table";
import { Alert, Close, Spin, Tick, Zap } from "./icons";
import { CopyOld, isBusy, MainButton, Questions, SecondButton, Settings, useAnswers } from "./parts";
import { HiddenRoster } from "./roster";
import { ScoreMarks } from "./score-marks";

/** Shows the box in the part of the page that the bar leaves free. */
function jump(id: string) {
  const box = document.getElementById(id);
  if (!box) return;
  const bar = document.querySelector("sgs-quicksync")?.shadowRoot?.querySelector<HTMLElement>(".bar");
  box.style.scrollMarginBottom = `${(bar?.offsetHeight ?? 0) + 24}px`;
  box.scrollIntoView({ block: "center", inline: "nearest" });
}

const Logo = () => (
  <b class="logo">
    <Zap />
  </b>
);

/**
 * For teachers who know the extension: one button in the corner, and words only when there is something to do or to know.
 * The colours and the scores on the SGS table say the rest.
 */
export function TableBar({ page, job, onClose }: { page: SgsPage; job: Job | null; onClose: () => void }) {
  const { state, press, way, batch } = useSync(page, job);
  const bar = useRef<HTMLElement>(null);
  const answers = useAnswers(state, batch);
  const { tone, title, lines, action, second } = say(answers.seen, "table", false, way);

  const busy = isBusy(state);
  const waits = busy || state.step === "reading";
  const plan = state.step === "plan" ? state.plan : null;
  const ready = plan?.status === "ready" && plan.tasks.length > 0 ? plan : null;
  const saved = state.step === "checked" && !state.wrong.length;
  /** Old scores are the only question, so its two answers are the buttons. */
  const picksOld = answers.old > 0 && !answers.confirm;
  const told = lines.filter((line) => line.tone || !(ready || waits || saved || plan?.status === "bad"));
  const only = ready && !told.length && !answers.old && !answers.confirm;
  const label = only ? `กรอก ${peopleIn(ready)} คน` : action?.label.replace("ที่คัดลอก", "");

  const close = useCallback(async () => {
    await page.keep(null);
    onClose();
  }, [page, onClose]);

  // The bar comes last on the SGS page, so bring the keyboard to it. Reading the copied scores takes it away, and so does a button that goes.
  useEffect(() => {
    const root = bar.current?.getRootNode() as ShadowRoot | undefined;
    if (state.step !== "reading" && !root?.activeElement) bar.current?.focus({ preventScroll: true });
  }, [state.step]);

  // Bring the first score that needs the teacher into view.
  const first = state.step === "checked" ? state.wrong[0] : plan?.status === "bad" ? plan.problems[0].id : "";
  useEffect(() => {
    if (first) jump(first);
  }, [first]);

  return (
    <>
      <ScoreMarks state={answers.seen} />
      <section class="bar" aria-label="SGS QuickSync" tabIndex={-1} ref={bar} onKeyDown={({ key }) => key === "Escape" && !busy && void close()}>
        {!only && <Logo />}
        <div class={only ? "sr" : "what"} role="status" data-testid="status">
          <strong class={tone}>
            {waits ? <Spin /> : saved ? <Tick /> : tone === "err" && <Alert />}
            {picksOld ? (
              <button type="button" class="jump" data-testid="jump-old" onClick={() => jump(answers.first)}>
                {answers.old} ช่องมีคะแนนเดิม
              </button>
            ) : (
              title.replace(/ \(\d+ ช่อง\)$/, "")
            )}
          </strong>
          {told.map(({ tone: lineTone, text, box }) => (
            <p key={text} class={lineTone}>
              {box ? (
                <button type="button" class="jump" data-testid="jump" onClick={() => jump(box)}>
                  {text}
                </button>
              ) : (
                text
              )}
            </p>
          ))}
        </div>
        {/* The scores are drawn over the page, where a screen reader cannot find them. */}
        <div class="sr">
          <HiddenRoster state={answers.seen} />
        </div>
        {answers.confirm && <Questions state={state} answers={answers} jump={jump} />}
        <CopyOld state={state} copy={(text) => copyFrom(bar.current?.getRootNode() as ShadowRoot, text)} />
        <SecondButton second={second} press={press} />
        {picksOld && answers.empty > 0 && (
          <button type="button" class="out" data-testid="how-empty" onClick={() => press("fill", true)}>
            เก็บของเดิม
          </button>
        )}
        {picksOld && (
          <button type="button" class="out" data-testid="how-replace" onClick={() => press("fill")}>
            แทนด้วยของใหม่
          </button>
        )}
        {!waits && !saved && !picksOld && (
          <MainButton state={state} action={action && { ...action, label: label ?? "" }} off={answers.off} press={(does) => press(does, answers.how === "empty")}>
            {only && <Logo />}
          </MainButton>
        )}
        {!busy && (
          <>
            <Settings busy={false} onOpen={() => void ask({ ask: "settings" })} />
            <button type="button" class="ib" data-testid="close" onClick={() => void close()}>
              <Close />
              <span>ปิด</span>
            </button>
          </>
        )}
      </section>
    </>
  );
}
