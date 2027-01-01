import { useEffect, useState } from "preact/hooks";
import { looksOf, needsConfirm, oldScores, onlyEmpty, replacedOld, replacing } from "../core/plan";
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

const LOOKS = { bad: "ต้องแก้", old: "ไม่ตรงกับเดิม", new: "จะกรอก", same: "ตรงอยู่แล้ว" };

/** What the colours in the SGS table mean, with how many boxes have each. */
export function Legend({ state }: { state: State }) {
  const looks = state.step === "plan" ? looksOf(state.plan) : [];
  if (!looks.length) return null;
  return (
    <ul class="legend" aria-label="สีของช่องในตาราง SGS" data-testid="legend">
      {(Object.keys(LOOKS) as (keyof typeof LOOKS)[]).map((each) => {
        const count = looks.filter(({ look }) => look === each).length;
        return count ? (
          <li key={each} class={each}>
            <i />
            {LOOKS[each]} {count}
          </li>
        ) : null;
      })}
    </ul>
  );
}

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

export type How = "empty" | "replace";

/** What the teacher has to answer before filling, and the plan as those answers make it. */
export function useAnswers(state: State) {
  const [sure, setSure] = useState(false);
  const [how, setHow] = useState<How | null>(null);
  const plan = state.step === "plan" && state.plan.status === "ready" ? state.plan : null;
  // Other scores have to be answered again. Reading the same ones once more does not count.
  const scores = plan ? JSON.stringify(plan.tasks) : state.step;
  useEffect(() => {
    setSure(false);
    setHow(null);
  }, [scores]);
  const confirm = !!plan && needsConfirm(plan);
  const old = plan ? replacing(plan).length : 0;
  const seen: State = plan && how === "empty" ? { step: "plan", plan: onlyEmpty(plan) } : state;
  return { sure, setSure, how, setHow, confirm, old, empty: plan ? plan.tasks.length - old : 0, seen, off: (confirm && !sure) || (old > 0 && !how) };
}
type Answers = ReturnType<typeof useAnswers>;

/** Old scores are never replaced by accident: with any in the way, the teacher picks one of these. */
const Replace = ({ how, setHow, old, empty }: Answers) => (
  <fieldset class="how">
    <legend class="sr">ช่องที่มีคะแนนเดิม</legend>
    {(empty ? (["empty", "replace"] as const) : (["replace"] as const)).map((each) => (
      <label key={each} data-testid={`how-${each}`}>
        <input type="radio" name="how" checked={how === each} onChange={() => setHow(each)} />
        <i />
        <span>{each === "empty" ? `ใส่เฉพาะช่องว่าง ${empty}\u00a0ช่อง` : `แทนคะแนนเดิม${empty ? "ด้วย" : ""} ${old}\u00a0ช่อง`}</span>
      </label>
    ))}
  </fieldset>
);

export const Questions = ({ state, answers }: { state: State; answers: Answers }) =>
  answers.confirm || answers.old ? (
    <div class="sure" id="sure">
      {answers.confirm && <Confirm state={state} on={answers.sure} set={answers.setSure} />}
      {answers.old > 0 && <Replace {...answers} />}
      {answers.off && <p class="hint">{answers.confirm && !answers.sure ? "ตรวจกับไฟล์ แล้วติ๊กก่อน" : "เลือกก่อนว่าจะทำอย่างไรกับคะแนนเดิม"}</p>}
    </div>
  ) : null;

/** The first and the last student with scores, to compare with the file. */
function Confirm({ state, on, set }: { state: State; on: boolean; set: (on: boolean) => void }) {
  const rows = "plan" in state && state.plan.status === "ready" ? state.plan.rows.filter(({ cells }) => cells.some(({ value }) => value)) : [];
  const people = rows.length > 1 ? [rows[0], rows[rows.length - 1]] : rows;
  const matched = "plan" in state && state.plan.status === "ready" && state.plan.matched;
  return (
    <>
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
    </>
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
      class="main"
      data-testid="main"
      aria-disabled={busy || off}
      aria-describedby={off ? "sure" : undefined}
      onClick={({ currentTarget }) => {
        if (busy) return;
        if (!off) return action && press(action.does);
        // Say what is missing, and go there.
        const sure = (currentTarget.getRootNode() as Document | ShadowRoot).querySelector<HTMLElement>("#sure");
        sure?.classList.add("look");
        sure?.querySelector<HTMLElement>("input:not(:checked)")?.focus();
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
