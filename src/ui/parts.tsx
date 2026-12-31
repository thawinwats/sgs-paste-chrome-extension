import { useEffect } from "preact/hooks";
import type { Say } from "../core/say";
import type { State } from "../core/use-sync";
import { Sliders, Spin, Tick, Zap } from "./icons";

export const Brand = () => (
  <>
    <b class="logo">
      <Zap />
    </b>
    <div>
      <strong>SGS QuickSync</strong>
      <small>โดย Math Now</small>
    </div>
  </>
);

export const Settings = ({ onOpen }: { onOpen: () => void }) => (
  <button type="button" class="ib" data-testid="settings" aria-label="ตั้งค่า" title="ตั้งค่า" onClick={onOpen}>
    <Sliders />
  </button>
);

export const Status = ({ title, lines }: Say) => (
  <div class="say" role="status" data-testid="status">
    <h2>{title}</h2>
    {lines.map(({ tone, text }) => (
      <p key={text} class={tone}>
        {text}
      </p>
    ))}
  </div>
);

/** Without IDs the order is the only link between the file and SGS, so the teacher confirms it. */
export const needsConfirm = (state: State) =>
  state.step === "plan" && state.plan.status === "ready" && !state.plan.matched && state.plan.tasks.length > 0;

/** Other scores have to be confirmed again. Reading the same ones once more does not count. */
export function useConfirmReset(state: State, setSure: (on: boolean) => void) {
  const scores = state.step === "plan" && state.plan.status === "ready" ? JSON.stringify(state.plan.tasks) : state.step;
  useEffect(() => setSure(false), [scores, setSure]);
}

export const Confirm = ({ on, set }: { on: boolean; set: (on: boolean) => void }) => (
  <label class="ck">
    <input type="checkbox" data-testid="confirm-order" checked={on} onChange={(event) => set(event.currentTarget.checked)} />
    <i>
      <Tick />
    </i>
    ลำดับในไฟล์ตรงกับ SGS
  </label>
);

export function MainButton({ state, action, off, press }: { state: State; action: Say["action"]; off: boolean; press: (does: NonNullable<Say["action"]>["does"]) => void }) {
  if (state.step === "saving" || state.step === "showing" || state.step === "reading") {
    return (
      <button type="button" class="main" disabled>
        <Spin />
        {state.step === "saving" ? "กำลังบันทึก" : "รอสักครู่"}
      </button>
    );
  }
  if (!action) return null;
  return (
    <button type="button" class={action.quiet ? "out" : "main"} data-testid="main" disabled={off} onClick={() => press(action.does)}>
      {action.label}
    </button>
  );
}
