import { useEffect, useRef, useState } from "preact/hooks";
import { type Cell, needsLook, type Plan, type Row } from "../core/plan";
import { getEveryone, setEveryone } from "../core/settings";
import type { State } from "../core/use-sync";
import { Tick } from "./icons";
import { Legend } from "./parts";

const EXAMPLE = [
  ["90001", "กานต์ ตัวอย่าง", "14", "9"],
  ["90002", "ขวัญ ตัวอย่าง", "21", "14"],
  ["90003", "คีตา ตัวอย่าง", "16", "19"],
];

const Saved = () => (
  <>
    <Tick />
    <span class="sr"> บันทึกแล้ว</span>
  </>
);

/** Which cells to copy, shown while there is nothing to check yet. */
export const Example = () => (
  <div class="eg">
    <p>ลากเลือกตั้งแต่เลขประจำตัวถึงคะแนนช่องสุดท้าย มีชื่ออยู่ตรงกลางได้</p>
    <table>
      <tbody>
        {EXAMPLE.map((row) => (
          <tr key={row[0]}>
            {row.map((cell) => (
              <td key={cell}>{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
    <p>ไฟล์ไม่มีเลขประจำตัวก็ใช้ได้ จะใส่ตามลำดับแถว</p>
  </div>
);

type Shown = Extract<Plan, { status: "ready" | "bad" }>;
const shownPlan = (state: State): Shown | null => {
  const plan = "plan" in state ? state.plan : null;
  return plan?.status === "ready" || plan?.status === "bad" ? plan : null;
};
const hasScore = (row: Row) => row.cells.some(({ value }) => value);
const headOf = (plan: Shown, name: string) => (plan.kind ? name : /^\d+$/.test(name) ? `ช่อง ${name}` : name);

/**
 * The students to look at, and every student after the switch is on.
 * Until the scores are saved it is a table like the one in Math Now: a score can be typed right in it, and Enter goes down.
 */
export function Roster({ state, edit, batch }: { state: State; edit: (key: string, value: string) => void; batch: number }) {
  const plan = shownPlan(state);
  const [everyone, setAll] = useState(false);
  useEffect(() => void getEveryone().then(setAll), []);
  // A row stays where it is while the teacher types in it, also when it is right again.
  const kept = useRef({ batch: -1, first: new Set<string>(), look: new Set<string>() });
  if ("plan" in state && state.plan.status === "empty") return <Example />;
  if (!plan) return null;

  const wrong = state.step === "checked" ? state.wrong : null;
  const isWrong = (row: Row) => row.cells.some(({ id, state: cell }) => cell === "bad" || wrong?.includes(id));
  const key = ({ no, id }: Row) => `${no} ${id}`;
  if (kept.current.batch !== batch) kept.current = { batch, first: new Set(plan.rows.filter(isWrong).map(key)), look: new Set() };
  const { first, look } = kept.current;
  for (const row of plan.rows) if (needsLook(plan, row) || isWrong(row)) look.add(key(row));
  const isFirst = (row: Row) => first.has(key(row)) || !!wrong?.length && isWrong(row);

  const rows = plan.rows.filter((row) => everyone || look.has(key(row))).sort((a, b) => Number(isFirst(b)) - Number(isFirst(a)));
  const rest = plan.rows.length - rows.length;
  const canType = state.step === "plan";
  const size = plan.kind ? "items" : plan.columns.length > 2 ? "tight" : "";

  const move = (event: KeyboardEvent & { currentTarget: HTMLInputElement }) => {
    const step = { Enter: 1, ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step || event.isComposing) return;
    event.preventDefault();
    const { currentTarget: box } = event;
    const column = [...(box.closest("table")?.querySelectorAll<HTMLInputElement>(`input[data-col="${box.dataset.col}"]`) ?? [])];
    const next = column[column.indexOf(box) + step];
    next?.select();
    next?.scrollIntoView({ block: "nearest" });
  };

  const score = (row: Row, cell: Cell, col: number) => {
    const { id, column, value, typed, before, state: now } = cell;
    const bad = now === "bad" || wrong?.includes(id);
    const old = !!before && (now === "new" || now === "kept");
    return (
      <td key={cell.key} class={bad ? "bad" : old && !wrong ? "old" : ""} data-box={id}>
        {old && now === "new" && (
          <s>
            <span class="sr">เดิม </span>
            {before}
          </s>
        )}
        {canType && now !== "kept" ? (
          <input
            value={typed ?? value}
            data-col={col}
            data-testid="score"
            inputMode={plan.columns[col].score ? "decimal" : "text"}
            autocomplete="off"
            aria-label={`${plan.kind ? "ข้อ " : ""}${headOf(plan, column)} เลขที่ ${row.no} ${row.name}`}
            aria-invalid={bad || undefined}
            aria-describedby={bad ? `why-${row.no}` : undefined}
            onInput={({ currentTarget }) => edit(cell.key, currentTarget.value)}
            onKeyDown={move}
          />
        ) : (
          <span>{now === "kept" ? before : value}</span>
        )}
      </td>
    );
  };

  const why = (row: Row) => {
    const problem = plan.status === "bad" ? plan.problems.find(({ id }) => row.cells.some((cell) => cell.id === id)) : undefined;
    if (!problem) return null;
    return (
      <tr key={`why ${key(row)}`} class="why-row">
        <td colSpan={row.cells.length + 2} id={`why-${row.no}`}>
          {problem.max === null ? (plan.kind ? "ใส่ได้เฉพาะเลขจำนวนเต็ม" : "ใส่ได้เฉพาะตัวเลข") : `ใส่ได้ไม่เกิน ${problem.max}`} แก้ตรงช่องนี้ได้เลย
        </td>
      </tr>
    );
  };

  return (
    <div class="list" data-testid="roster" role="region" aria-label="คะแนนที่จะกรอก">
      <Legend state={state} />
      {rows.length > 0 && (
        <div class="rows" tabIndex={canType ? undefined : 0}>
          <table class={size}>
            <colgroup>
              <col class="no" />
              <col class="who" />
              {plan.columns.map(({ field }) => (
                <col key={field} class="num" />
              ))}
            </colgroup>
            <thead>
              <tr>
                <th>
                  <span aria-hidden="true">ที่</span>
                  <span class="sr">เลขที่</span>
                </th>
                <th>นักเรียน</th>
                {plan.columns.map(({ field, name, max }, col) => (
                  <th key={field}>
                    {headOf(plan, name)}
                    {!plan.kind && max !== null && <small>เต็ม {max}</small>}
                    {!plan.kind && plan.headings[col] && <small title={plan.headings[col]}>ไฟล์: {plan.headings[col]}</small>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.flatMap((row) => [
                <tr key={key(row)}>
                  <td>{row.no}</td>
                  <td title={[row.id, row.name].filter(Boolean).join(" ")}>
                    {row.name || row.id}
                    {!!wrong?.length && hasScore(row) && !isWrong(row) && <Saved />}
                    {row.file === null ? <small>ไม่อยู่ในไฟล์</small> : row.called && (!plan.matched || ("otherNames" in plan && plan.otherNames.includes(row.no))) && <small>ในไฟล์: {row.called}</small>}
                  </td>
                  {row.cells.map((cell, col) => score(row, cell, col))}
                </tr>,
                why(row),
              ])}
            </tbody>
          </table>
        </div>
      )}
      <label class="all" data-testid="everyone">
        <span>
          {everyone ? `ทั้งหมด ${plan.rows.length} คน` : `${rows.length ? "อีก " : ""}${rest} คน ${wrong ? "บันทึกแล้ว" : state.step === "saving" ? "กำลังบันทึก" : "ไม่มีอะไรต้องแก้"}`}
        </span>
        <b>แสดงทุกคน</b>
        <input
          type="checkbox"
          role="switch"
          checked={everyone}
          onChange={({ currentTarget }) => {
            setAll(currentTarget.checked);
            void setEveryone(currentTarget.checked);
          }}
        />
        <i />
      </label>
    </div>
  );
}

/** The scores in words, for the layout that draws them over the SGS page, where a screen reader cannot find them. */
export function HiddenRoster({ state }: { state: State }) {
  const plan = shownPlan(state);
  if (!plan) return null;
  const wrong = state.step === "checked" ? state.wrong : null;
  return (
    <table>
      <thead>
        <tr>
          <th>นักเรียน</th>
          {plan.columns.map(({ field, name }) => (
            <th key={field}>{headOf(plan, name)}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {plan.rows.map(({ no, id, name, cells }) => (
          <tr key={no + id}>
            <td>
              เลขที่ {no} {name || id}
            </td>
            {cells.map(({ key, id: box, value, before, state: now }) => (
              <td key={key}>
                {now === "kept" ? `คงเดิม ${before}` : `${before && now === "new" ? `เดิม ${before} เป็น ` : ""}${value || "ว่าง"}`}
                {now === "bad" ? " ต้องแก้" : wrong?.includes(box) ? " ยังไม่ได้บันทึก" : ""}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
