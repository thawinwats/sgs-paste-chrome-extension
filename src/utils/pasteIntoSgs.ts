/** What happened, for the popup to say. Nothing is written unless `status` is "started" or "done". */
export type PasteResult =
  | { status: "started" | "done"; boxes: number; same: number; seconds: number }
  | { status: "busy" }
  | { status: "no-students" }
  | { status: "empty" }
  | { status: "no-column" }
  | { status: "columns"; expected: number; copied: number }
  | { status: "rows"; shown: number; copied: number; total: number }
  | { status: "locked"; column: string }
  | { status: "not-a-score"; row: number; column: string; value: string }
  | { status: "over"; row: number; column: string; value: string; max: number };

/**
 * Fills the SGS page that is open. Chrome sends only this function's own text to the page, so it
 * can use nothing from outside itself: every helper lives inside it.
 *
 * Everything is checked before the first box is written.
 */
export function pasteIntoSgs(copied: string, pauseMs = 300): PasteResult {
  type Column = { field: string; name: string };
  type Student = { prefix: string; who: string };
  type Task = { id: string; who: string; value: string };

  const BANNER_ID = "sgs-quicksync-status";
  const running = document.getElementById(BANNER_ID);
  if (running?.dataset.running === "true") return { status: "busy" };
  running?.remove();

  /** The student's number, ID and name: the cells before the boxes. Totals after them change while filling. */
  const whoIs = (box: Element) => {
    // A box can sit in a small table of its own, so look outwards for the student's row.
    for (let row = box.closest("tr"); row; row = row.parentElement?.closest("tr") ?? null) {
      let who = "";
      for (const cell of row.children) {
        if (cell.contains(box)) break;
        if (!cell.querySelector('input[type="text"]')) who += ` ${cell.textContent}`;
      }
      if (/\d/.test(who)) return who.replace(/\s+/g, " ").trim();
    }
    return "";
  };

  // SGS names every box after its row and column, such as ..._ctl00_S1 for the first student.
  const students: Student[] = [];
  let kind = "";
  for (const box of document.querySelectorAll<HTMLInputElement>(
    'input[type="text"][id*="TableControlRepeater_ctl"]',
  )) {
    const parts = box.id.match(/^(.*TblTranscripts([QL]?)TableControlRepeater_ctl\d+_)\w+$/);
    if (!parts || students.some((student) => student.prefix === parts[1])) continue;
    kind = parts[2];
    students.push({ prefix: parts[1], who: whoIs(box) });
  }
  if (!students.length) return { status: "no-students" };

  // Blank lines and cells are kept: they are students or items without a score.
  const lines = copied.replace(/\r/g, "").split("\n");
  if (!copied.trim()) return { status: "empty" };
  // Excel ends what it copies with a line break. Only an extra line is dropped, not a last student without a score.
  if (lines.length > students.length && lines[lines.length - 1] === "") lines.pop();
  const comma = kind !== "" && !copied.includes("\t") && copied.includes(",");
  const data = lines.map((line) => line.split(comma ? "," : "\t").map((cell) => cell.trim()));
  const width = Math.max(...data.map((row) => row.length));

  let columns: Column[] = [];
  if (kind) {
    for (let n = 1; document.getElementById(`${students[0].prefix}${kind}${n}`); n++) {
      columns.push({ field: `${kind}${n}`, name: String(n) });
    }
    if (width > columns.length) return { status: "columns", expected: columns.length, copied: width };
    columns = columns.slice(0, width);
  } else {
    for (const tick of document.querySelectorAll<HTMLInputElement>('tr.tch input[type="checkbox"]')) {
      const field = tick.getAttribute("onclick")?.match(/check\(this\.checked,\s*'(\w+)'/)?.[1];
      if (!tick.checked || !field) continue;
      columns.push({ field, name: tick.closest("th")?.querySelector("a")?.textContent?.trim() || field });
    }
    if (!columns.length) return { status: "no-column" };
    if (width !== columns.length) return { status: "columns", expected: columns.length, copied: width };
  }

  const total = Number(document.querySelector('[id$="Pagination__TotalItems"]')?.textContent) || students.length;
  if (data.length !== students.length) {
    return { status: "rows", shown: students.length, copied: data.length, total };
  }

  const tasks: Task[] = [];
  let same = 0;
  for (const [at, student] of students.entries()) {
    for (const [col, { field, name }] of columns.entries()) {
      const value = data[at][col] ?? "";
      if (!value) continue;
      const box = document.getElementById(student.prefix + field) as HTMLInputElement | null;
      if (!box || box.disabled) return { status: "locked", column: name };

      const isScore = kind !== "" || /^(S\d+|Midterm|Final)$/.test(field);
      if (isScore) {
        if (!/^\d+(\.\d+)?$/.test(value) || (kind && !/^\d+$/.test(value))) {
          return { status: "not-a-score", row: at + 1, column: name, value };
        }
        // SGS keeps the full score in the rule on each box: CheckValue(box, 'S1', '25', ...).
        const rule = box.getAttribute("onchange")?.match(/'(?:S\d+|Midterm|Final)'\s*,\s*'([\d.]+)'/);
        const max = kind ? 3 : rule ? Number(rule[1]) : Number.POSITIVE_INFINITY;
        if (Number(value) > max) return { status: "over", row: at + 1, column: name, value, max };
      }
      // Skip only what SGS itself loaded: a value typed since then may not be saved yet.
      const old = box.value.trim();
      const equal = isScore ? old !== "" && Number(old) === Number(value) : old === value;
      if (equal && box.value === box.defaultValue) same++;
      else tasks.push({ id: box.id, who: student.who, value });
    }
  }

  // The popup closes as soon as the teacher clicks anywhere, so progress is shown on the page.
  const banner = document.createElement("div");
  banner.id = BANNER_ID;
  banner.dataset.running = "true";
  banner.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:2147483647";
  const root = banner.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = `
    div{width:320px;box-sizing:border-box;padding:16px;border-radius:16px;background:#fff;color:#1e293b;
      border:1px solid #cbd5e1;box-shadow:0 8px 24px #0003;font:14px/1.6 "Sarabun","Noto Sans Thai",Tahoma,sans-serif}
    b{display:block;font-size:16px}
    p{margin:4px 0 12px}
    button{min-height:40px;padding:0 16px;border:0;border-radius:10px;background:#4f46e5;color:#fff;
      font:inherit;font-weight:700;cursor:pointer}
    button:focus-visible{outline:3px solid #a5b4fc}`;
  const card = document.createElement("div");
  card.setAttribute("role", "status");
  const title = document.createElement("b");
  const text = document.createElement("p");
  const button = document.createElement("button");
  button.type = "button";
  card.append(title, text, button);
  root.append(style, card);
  document.documentElement.append(banner);

  let stopped = false;
  const stayOnPage = (event: BeforeUnloadEvent) => {
    event.preventDefault();
    event.returnValue = "";
  };
  const finish = (heading: string, message: string) => {
    banner.dataset.running = "false";
    window.removeEventListener("beforeunload", stayOnPage);
    title.textContent = heading;
    text.textContent = message;
    button.textContent = "ปิด";
    button.onclick = () => banner.remove();
  };
  const finishAll = () => {
    const kept = same ? ` (อีก ${same} ช่องตรงอยู่แล้ว)` : "";
    const rest = total > students.length ? ` ยังมีนักเรียนอีก ${total - students.length} คนที่ไม่ได้แสดงในหน้านี้` : "";
    const next = kind ? "กดปุ่มบันทึกของ SGS ก่อนออกจากหน้านี้" : "โหลดหน้าใหม่ แล้วดูว่าคะแนนอยู่ครบ";
    finish(`กรอกแล้ว ${tasks.length} ช่อง`, `${next}${kept}${rest}`);
  };
  /** False when the page now shows someone else in that box, for example after changing class. */
  const write = ({ id, who, value }: Task) => {
    const box = document.getElementById(id) as HTMLInputElement | null;
    if (!box || box.disabled || whoIs(box) !== who) return false;
    box.focus();
    box.value = value;
    // SGS saves a score when its box reports a change. Setting the value alone does not report one.
    box.dispatchEvent(new Event("change", { bubbles: true }));
    box.blur();
    return true;
  };
  const pageChanged = (done: number) =>
    finish(`หยุดแล้ว กรอกไป ${done} จาก ${tasks.length} ช่อง`, "หน้า SGS เปลี่ยนไประหว่างกรอก ตรวจวิชาและกลุ่ม แล้ววางใหม่");

  // The other two pages are saved with the SGS button, so their boxes need no pause between them.
  if (kind || !tasks.length) {
    const done = tasks.findIndex((task) => !write(task));
    if (done < 0) finishAll();
    else pageChanged(done);
    return { status: "done", boxes: done < 0 ? tasks.length : done, same, seconds: 0 };
  }

  window.addEventListener("beforeunload", stayOnPage);
  button.textContent = "หยุด";
  button.onclick = () => {
    stopped = true;
  };
  const fill = async () => {
    for (const [done, task] of tasks.entries()) {
      if (stopped) {
        finish(`หยุดแล้ว กรอกไป ${done} จาก ${tasks.length} ช่อง`, "ช่องที่กรอกไปแล้วยังอยู่ วางใหม่เพื่อกรอกต่อได้");
        return;
      }
      if (!write(task)) {
        pageChanged(done);
        return;
      }
      title.textContent = `กำลังกรอก ${done + 1} จาก ${tasks.length} ช่อง`;
      text.textContent = "อย่าเปลี่ยนวิชา กลุ่ม หรือปิดแท็บนี้จนกว่าจะเสร็จ";
      // SGS is shared by schools across the country, so scores go in one at a time.
      await new Promise((resolve) => setTimeout(resolve, pauseMs));
    }
    finishAll();
  };
  void fill();
  return { status: "started", boxes: tasks.length, same, seconds: Math.ceil((tasks.length * pauseMs) / 1000) };
}
