import { useEffect, useState } from "preact/hooks";
import { oldScores, replacedOld } from "../core/plan";
import type { Say } from "../core/say";
import type { State } from "../core/use-sync";
import { Alert, Sliders, Spin, Tick, Zap } from "./icons";

export const GUIDE = "https://math-now-th.vercel.app/sgs-paste";
type Press = (does: NonNullable<Say["action"]>["does"]) => void;

export const Brand = ({ heading: Name = "strong" }: { heading?: "h1" | "strong" }) => (
  <>
    <b class="logo">
      <Zap />
    </b>
    <div>
      <Name class="name">SGS QuickSync</Name>
      <small>โดย Math Now</small>
    </div>
  </>
);

/** While SGS is saving, opening another page would close the small window before the scores are checked. */
export const Settings = ({ busy, onOpen }: { busy: boolean; onOpen: () => void }) => (
  <button type="button" class="ib" data-testid="settings" aria-disabled={busy} onClick={() => !busy && onOpen()}>
    <Sliders />
    ตั้งค่า
  </button>
);

/** `jump` shows a box in SGS, where the layout can do that. */
export const Status = ({ tone, title, place, lines, help, jump }: Say & { jump?: (box: string) => void }) => (
  <div class="say" data-testid="status">
    <div role="status">
      <h2 class={tone}>
        {tone && (tone === "good" ? <Tick /> : <Alert />)}
        {title}
      </h2>
      {place && <p class="place">{place}</p>}
      {lines.map(({ tone: lineTone, text, box }) => (
        <p key={text} class={lineTone}>
          {box && jump ? (
            <button type="button" class="jump" data-testid="jump" onClick={() => jump(box)}>
              {text}
            </button>
          ) : (
            text
          )}
        </p>
      ))}
    </div>
    {help && (
      <a href={GUIDE} target="_blank" rel="noreferrer">
        วิธีใช้
      </a>
    )}
  </div>
);

export const isBusy = ({ step }: State) => step === "saving" || step === "showing";

/**
 * Without IDs the order is the only link between the file and SGS, so the teacher confirms it.
 * The same goes for a file whose names or headings do not fit.
 */
export function needsConfirm(state: State): boolean {
  if (state.step !== "plan" || state.plan.status !== "ready" || !state.plan.tasks.length) return false;
  const { matched, otherNames, clash, rows } = state.plan;
  return !matched || clash.length > 0 || otherNames.length > rows.length / 2;
}

/** Other scores have to be confirmed again. Reading the same ones once more does not count. */
export function useConfirmReset(state: State, setSure: (on: boolean) => void) {
  const scores = state.step === "plan" && state.plan.status === "ready" ? JSON.stringify(state.plan.tasks) : state.step;
  useEffect(() => setSure(false), [scores, setSure]);
}

/** The first and the last student with scores, to compare with the file. */
export function Confirm({ state, on, set }: { state: State; on: boolean; set: (on: boolean) => void }) {
  const rows = "plan" in state && state.plan.status === "ready" ? state.plan.rows.filter(({ cells }) => cells.some(({ value }) => value)) : [];
  const people = rows.length > 1 ? [rows[0], rows[rows.length - 1]] : rows;
  const matched = "plan" in state && state.plan.status === "ready" && state.plan.matched;
  return (
    <div class="sure" id="sure">
      <ul>
        {people.map(({ no, id, name, cells }) => (
          <li key={no + id}>
            <span>
              เลขที่ {no} {name || id}
            </span>
            <b>{cells.map(({ value }) => value || "ว่าง").join(", ")}</b>
          </li>
        ))}
      </ul>
      <label class="ck">
        <input type="checkbox" data-testid="confirm-order" checked={on} onChange={(event) => set(event.currentTarget.checked)} />
        <i>
          <Tick />
        </i>
        {matched ? "ตรวจกับไฟล์แล้ว กรอกได้" : people.length > 1 ? "ตรงกับไฟล์ทั้งสองคน" : "ตรงกับไฟล์"}
      </label>
      <p class="hint">ตรวจกับไฟล์ แล้วติ๊กตรงนี้ก่อน</p>
    </div>
  );
}

/** After old scores were replaced, they can still be taken back. That matters most when the check did not finish. */
export function CopyOld({ state, copy }: { state: State; copy: (text: string) => boolean }) {
  const [done, setDone] = useState<boolean | null>(null);
  const plan = state.step === "checked" ? state.plan : state.step === "unsure" ? state.tried : null;
  useEffect(() => setDone(null), [plan]);
  if (!plan || !replacedOld(plan)) return null;
  return (
    <button type="button" class="out" data-testid="copy-old" onClick={() => setDone(copy(oldScores(plan)))}>
      {done === null ? "คัดลอกคะแนนเดิม" : done ? "คัดลอกแล้ว วางเก็บไว้ในไฟล์ได้" : "คัดลอกไม่ได้ กดอีกครั้ง"}
    </button>
  );
}

/**
 * The same button stays in place through every step, so that the keyboard does not lose it.
 * For the same reason it says that it is off instead of being disabled.
 */
export function MainButton({ state, action, off, press }: { state: State; action: Say["action"]; off: boolean; press: Press }) {
  const busy = isBusy(state) || state.step === "reading";
  if (!busy && !action) return null;
  return (
    <button
      type="button"
      class={!busy && action?.quiet ? "out" : "main"}
      data-testid="main"
      aria-disabled={busy || off}
      aria-describedby={off ? "sure" : undefined}
      onClick={({ currentTarget }) => {
        if (busy) return;
        if (!off) return action && press(action.does);
        // Say what is missing, and go there.
        const sure = (currentTarget.getRootNode() as Document | ShadowRoot).querySelector<HTMLElement>("#sure");
        sure?.classList.add("look");
        sure?.querySelector("input")?.focus();
      }}
    >
      {busy ? (
        <>
          <Spin />
          {state.step === "saving" ? "กำลังบันทึก" : "รอสักครู่"}
        </>
      ) : (
        action?.label
      )}
    </button>
  );
}

export const SecondButton = ({ second, press }: { second: Say["second"]; press: Press }) =>
  second ? (
    <button type="button" class="out" data-testid="second" onClick={() => press(second.does)}>
      {second.label}
    </button>
  ) : null;
