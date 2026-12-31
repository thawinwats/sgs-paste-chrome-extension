import type { Row } from "../core/plan";
import type { State } from "../core/use-sync";
import { Tick } from "./icons";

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

/** `hidden` is for the layout that draws the scores on the SGS page itself. */
export function Roster({ state, hidden = false }: { state: State; hidden?: boolean }) {
  const plan = "plan" in state ? state.plan : null;
  if (plan?.status === "empty") return hidden ? null : <Example />;
  if (plan?.status !== "ready" && plan?.status !== "bad") return null;

  const many = plan.columns.length > 3;
  const wrong = state.step === "checked" ? state.wrong : null;
  /** SGS has these scores now. */
  const isSaved = (row: Row) => !!wrong && row.cells.some(({ value }) => value) && !isHot(row);
  const isHot = (row: Row) => row.cells.some(({ id, state }) => state === "bad" || wrong?.includes(id));
  // A student who needs the teacher's attention comes first.
  const rows = [...plan.rows].sort((a, b) => Number(isHot(b)) - Number(isHot(a)));
  return (
    <div class={`cardt ${many ? "many" : ""}`} data-testid="roster" tabIndex={hidden ? undefined : 0} role="region" aria-label="คะแนนที่จะกรอก">
      <table>
        <thead>
          <tr>
            <th>เลขที่</th>
            <th>นักเรียน</th>
            {plan.columns.map(({ field, name, max }, col) => (
              <th key={field}>
                {plan.kind ? name : /^\d+$/.test(name) ? `ช่อง ${name}` : name}
                {!plan.kind && max !== null && <small>เต็ม {max}</small>}
                {!plan.kind && plan.headings[col] && <small class="from" title={plan.headings[col]}>ไฟล์: {plan.headings[col]}</small>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.no + row.id} class={isHot(row) ? "hot" : ""}>
              <td>
                {row.no}
                {isSaved(row) && <Saved />}
              </td>
              <td>
                <span class="who">{row.name || row.id}</span>
                {plan.matched ? row.name && <small>{"otherNames" in plan && plan.otherNames.includes(row.no) ? `ในไฟล์: ${row.called}` : row.id}</small> : row.file && <small>{row.called ? `ในไฟล์: ${row.called}` : `แถวที่ ${row.file} ในไฟล์`}</small>}
              </td>
              {row.cells.some(({ value }) => value) ? (
                row.cells.map(({ id, column, value, before, state: cell }) => {
                  const bad = cell === "bad" || wrong?.includes(id);
                  const old = before && cell === "new";
                  return (
                    <td key={column} class={bad ? "x" : old && !wrong ? "old" : ""} data-box={id}>
                      {old && (
                        <s>
                          <span class="sr">เดิม </span>
                          {before}
                          <span class="sr"> เป็น </span>
                        </s>
                      )}
                      {cell === "kept" ? (
                        <>
                          {before} <small>คงเดิม</small>
                        </>
                      ) : value || (
                        <span class="blank">
                          {before ? <small>คงเดิม {before}</small> : many ? "-" : "ว่าง"}
                        </span>
                      )}
                      {bad && <span class="sr"> {wrong ? "ยังไม่ได้บันทึก" : "ต้องแก้"}</span>}
                      {wrong && value && !bad && cell !== "kept" && isHot(row) && <Saved />}
                    </td>
                  );
                })
              ) : (
                <td colSpan={row.cells.length} class="na">
                  {row.file === null ? "ไม่อยู่ในไฟล์" : "ไม่มีคะแนน"}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
