import type { Row } from "../core/plan";
import type { State } from "../core/use-sync";
import { Tick } from "./icons";

const EXAMPLE = [
  ["90001", "กานต์ ตัวอย่าง", "14", "9"],
  ["90002", "ขวัญ ตัวอย่าง", "21", "14"],
  ["90003", "คีตา ตัวอย่าง", "16", "19"],
];

/** Which cells to copy, shown while there is nothing to check yet. */
const Example = () => (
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

export function Roster({ state }: { state: State }) {
  const plan = "plan" in state ? state.plan : null;
  if (plan?.status === "empty") return <Example />;
  if (plan?.status !== "ready" && plan?.status !== "bad") return null;

  const wrong = state.step === "checked" ? state.wrong : null;
  const isHot = (row: Row) => row.cells.some(({ id, state }) => state === "bad" || wrong?.includes(id));
  // A student who needs the teacher's attention comes first.
  const rows = [...plan.rows].sort((a, b) => Number(isHot(b)) - Number(isHot(a)));
  return (
    <div class={`cardt ${plan.columns.length > 3 ? "many" : ""}`} data-testid="roster" tabIndex={0} role="region" aria-label="คะแนนที่จะกรอก">
      <table>
        <thead>
          <tr>
            <th>เลขที่</th>
            <th>นักเรียน</th>
            {plan.columns.map(({ field, name, max }) => (
              <th key={field}>
                {plan.kind ? name : /^\d+$/.test(name) ? `ช่อง ${name}` : name}
                {!plan.kind && max !== null && <small>เต็ม {max}</small>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.no + row.id} class={isHot(row) ? "hot" : ""}>
              <td>{row.no}</td>
              <td title={row.name}>
                {row.name || row.id}
                {plan.matched ? row.name && <small>{row.id}</small> : row.file && <small>แถวที่ {row.file} ในไฟล์</small>}
              </td>
              {row.cells.some(({ value }) => value) ? (
                row.cells.map(({ id, column, value, before, state: cell }) => {
                  const bad = cell === "bad" || wrong?.includes(id);
                  return (
                    <td key={column} class={bad ? "x" : ""}>
                      {before && cell === "new" && !wrong && <s title="คะแนนเดิม">{before}</s>}
                      {value}
                      {wrong && value && !bad && !plan.kind && <Tick />}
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
