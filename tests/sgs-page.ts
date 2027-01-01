/** Copies of the SGS pages, as small as the extension needs. Every student here is made up. */
export type SgsPage = { kind: "" | "Q" | "L"; students: number; total?: number; ticked?: string[]; first?: number; saved?: Record<string, string>; group?: string };

const COLUMNS = [
  { field: "S1", name: "1", max: 25 },
  { field: "S2", name: "2", max: 10 },
  { field: "S3", name: "3", max: 0 },
  { field: "Midterm", name: "กลางภาค", max: 20 },
  { field: "Final", name: "ปลายภาค", max: 20 },
  { field: "Remark", name: "Remark", max: null },
];
const TITLES = { "": "บันทึกผลการเรียน ตลอดภาคเรียน", Q: "บันทึก คุณลักษณะอันพึงประสงค์", L: "บันทึก การอ่าน คิดวิเคราะห์ และเขียน" };

export const boxId = (kind: string, row: number, field: string) =>
  `ctl00_PageContent_TblTranscripts${kind}TableControlRepeater_ctl${String(row).padStart(2, "0")}_${field}`;

export function sgsPage({ kind, students, total = students, ticked = [], first = 1, saved = {}, group = "1" }: SgsPage): string {
  const fields = kind
    ? Array.from({ length: kind === "Q" ? 10 : 5 }, (_, i) => ({ field: `${kind}${i + 1}`, name: String(i + 1), max: null }))
    : COLUMNS;
  const heads = fields.map(({ field, name, max }) =>
    kind
      ? `<th>${name}</th>`
      : `<th><input type="checkbox" onclick="check(this.checked,'${field}');" ${ticked.includes(field) ? "checked" : ""}><a>${name}</a><br>${max ?? ""}</th>`,
  );
  const rows = Array.from({ length: students }, (_, row) => {
    const boxes = fields.map(({ field, max }) => {
      const id = boxId(kind, row, field);
      const change = max === null ? "changed(this)" : `CheckValue(document.getElementById('${id}'),'${field}','${max}','1');return false;`;
      const off = kind || ticked.includes(field) ? "" : "disabled";
      return `<td class="ttc"><table><tbody><tr><td><input type="text" size="2" id="${id}" value="${saved[`${row}_${field}`] ?? ""}" onchange="${change}" ${off}></td></tr></tbody></table></td>`;
    });
    const no = first + row;
    return `<tr><td class="ttc">7</td><td class="ttc">${no}</td><td class="ttc">${String(90000 + no)}</td><td class="ttc">นักเรียนตัวอย่าง ${no}</td>${boxes.join("")}<td class="ttc"><span class="percent">0%</span></td></tr>`;
  });
  return `<div id="ctl00_PageContent_UpdatePanel1"><table><tbody><tr><td>${TITLES[kind]}</td></tr></tbody></table>
รายวิชา <select id="ctl00_PageContent_ClassSubjectIDFilter"><option>ค00001 วิชาตัวอย่าง</option></select> กลุ่ม <select id="ctl00_PageContent_ClassSectionNoFilter"><option>${group}</option></select>
<b><span id="ctl00_PageContent_TblTranscriptsPagination__TotalItems">${total}</span></b> รายการ <input type="text" id="ctl00_PageContent_TblTranscriptsPagination__PageSize" value="10"><a id="ctl00_PageContent_TblTranscriptsPagination__PageSizeButton" href="javascript:__doPostBack('PageSizeButton','')">/ หน้า</a>
<table id="scores"><tbody><tr class="tch"><th>ห้อง</th><th>เลขที่</th><th>เลขประจำตัว</th><th>ชื่อ-นามสกุล</th>${heads.join("")}</tr>${rows.join("")}</tbody></table><input type="image" id="ctl00_PageContent_TblTranscripts${kind}SaveButton"></div>`;
}
