import type { CheckResult, Column, Kind, Look, PageRead, Student, Task } from "../core/types";

/*
 * These functions run inside the SGS page. The side panel and the small window send them there as
 * text, so each one can use nothing from outside itself: every helper lives inside it.
 */

/** Reads the open page. Nothing is changed. */
export function readPage(): PageRead {
  const titles = ["บันทึกผลการเรียน", "บันทึก คุณลักษณะอันพึงประสงค์", "บันทึก การอ่าน คิดวิเคราะห์ และเขียน"];
  const cells = document.querySelectorAll("#ctl00_PageContent_UpdatePanel1 td");
  if (![...cells].some((cell) => titles.some((title) => cell.textContent?.includes(title)))) return { status: "other" };

  const text = (node: Element) => (node.textContent ?? "").replace(/\s+/g, " ").trim();
  /** The cells before the boxes: class, number, ID and name. Totals after them change while filling. */
  const cellsOf = (box: Element): string[] => {
    // A box can sit in a small table of its own, so look outwards for the student's row.
    for (let row = box.closest("tr"); row; row = row.parentElement?.closest("tr") ?? null) {
      const found: string[] = [];
      for (const cell of row.children) {
        if (cell.contains(box)) break;
        if (!cell.querySelector('input[type="text"]') && text(cell)) found.push(text(cell));
      }
      if (/\d/.test(found.join(""))) return found;
    }
    return [];
  };

  // SGS names every box after its row and column, such as ..._ctl00_S1 for the first student.
  const found: { prefix: string; cells: string[] }[] = [];
  let kind: Kind = "";
  for (const box of document.querySelectorAll('input[type="text"][id*="TableControlRepeater_ctl"]')) {
    const parts = box.id.match(/^(.*TblTranscripts([QL]?)TableControlRepeater_ctl\d+_)\w+$/);
    if (!parts || found.some(({ prefix }) => prefix === parts[1])) continue;
    kind = parts[2] as Kind;
    found.push({ prefix: parts[1], cells: cellsOf(box) });
  }
  // Names the open class, so that the teacher sees where the scores will go.
  const chosen = (name: string) => {
    const list = document.querySelector<HTMLSelectElement>(`select[id$="${name}"]`);
    const words = list?.selectedOptions[0]?.text.replace(/\s+/g, " ").trim() ?? "";
    return /^[-*\s]*(any|please select|กรุณาเลือก|โปรดเลือก|ทั้งหมด)?[-*\s]*$/i.test(words) ? "" : words;
  };
  if (!found.length) return { status: "no-class", chosen: !!chosen("ClassSectionNoFilter") };

  const columns: Column[] = [];
  if (kind) {
    for (let n = 1; document.getElementById(`${found[0].prefix}${kind}${n}`); n++) {
      columns.push({ field: `${kind}${n}`, name: String(n), score: true, max: 3 });
    }
  } else {
    for (const tick of document.querySelectorAll<HTMLInputElement>('tr.tch input[type="checkbox"]')) {
      const field = tick.getAttribute("onclick")?.match(/check\(this\.checked,\s*'(\w+)'/)?.[1];
      if (!tick.checked || !field) continue;
      const name = tick.closest("th")?.querySelector("a")?.textContent?.trim() || field;
      columns.push({ field, name, score: /^(S\d+|Midterm|Final)$/.test(field), max: null });
    }
  }

  const students = found.map(({ prefix, cells }): Student => {
    const boxes = columns.map((column) => {
      const box = document.getElementById(prefix + column.field) as HTMLInputElement | null;
      // SGS keeps the full score in the rule on each box: CheckValue(box, 'S1', '25', ...).
      const rule = box?.getAttribute("onchange")?.match(/'(?:S\d+|Midterm|Final)'\s*,\s*'([\d.]+)'/);
      if (rule && column.score) column.max = Number(rule[1]);
      return {
        id: prefix + column.field,
        value: box?.value ?? "",
        saved: box?.defaultValue ?? "",
        locked: !box || box.disabled || box.readOnly,
        max: column.score ? (rule ? Number(rule[1]) : column.max) : null,
      };
    });
    // The name comes after the ID, and the ID after the student's number.
    const name = cells.findIndex((cell, at) => at > 0 && /\p{L}/u.test(cell) && /^\d+$/.test(cells[at - 1]));
    const before = cells.slice(0, name < 0 ? undefined : name).filter((cell) => /^\d+$/.test(cell));
    const id = before.length > 1 || (before[0] ?? "").length > 3 ? (before.pop() ?? "") : "";
    return { no: before.pop() ?? "", id, name: name < 0 ? "" : cells.slice(name).join(" "), who: cells.join(" "), boxes };
  });

  const group = chosen("ClassSectionNoFilter");
  return {
    status: "ok",
    kind,
    place: [chosen("ClassSubjectIDFilter"), /^\d/.test(group) ? `กลุ่ม ${group}` : group].filter(Boolean).join(" · "),
    columns,
    students,
    total: Math.max(students.length, Number(document.querySelector('[id$="Pagination__TotalItems"]')?.textContent) || 0),
    canSave: !!document.querySelector('[id*="TblTranscripts"][id$="SaveButton"]'),
  };
}

/**
 * Fills the boxes and presses SGS's own save button. Nothing is written when any
 * box no longer belongs to the student it was read for.
 */
export function fillPage(tasks: Task[]): boolean {
  const squeeze = (text: string | null) => (text ?? "").replace(/\s+/g, "");
  const isRowOf = (box: Element, who: string) => {
    for (let row = box.closest("tr"); row; row = row.parentElement?.closest("tr") ?? null) {
      const text = squeeze(row.textContent);
      if (/\d/.test(text)) return text.includes(squeeze(who));
    }
    return false;
  };
  const boxes = tasks.map(({ id }) => document.getElementById(id) as HTMLInputElement | null);
  const button = document.querySelector<HTMLElement>('[id*="TblTranscripts"][id$="SaveButton"]');
  if (!button) return false;
  const isScores = button.id.endsWith("_TblTranscriptsSaveButton");
  for (const [at, { who, before }] of tasks.entries()) {
    const box = boxes[at];
    if (!box || box.disabled || box.value !== before || !isRowOf(box, who)) return false;
  }
  for (const [at, { value }] of tasks.entries()) {
    const box = boxes[at] as HTMLInputElement;
    box.value = value;
    // The traits and reading pages work out their result from this. The score page would save every
    // box in its own request, and refuses some when they come together, so it is saved once below.
    if (!isScores) box.dispatchEvent(new Event("change", { bubbles: true }));
  }
  // Saving loads the page again. The mark tells checkPage whether this is still the old page.
  if (boxes[0]) boxes[0].dataset.sgsQuicksync = "saving";
  // Answer first, because the click takes this page away.
  setTimeout(() => button.click(), 50);
  return true;
}

/** Reads the filled boxes again once SGS has loaded the page with what it saved. */
export function checkPage(tasks: Task[]): CheckResult {
  if (document.readyState !== "complete" || document.querySelector("[data-sgs-quicksync]")) return { status: "waiting" };
  const squeeze = (text: string | null) => (text ?? "").replace(/\s+/g, "");
  const isRowOf = (box: Element, who: string) => {
    for (let row = box.closest("tr"); row; row = row.parentElement?.closest("tr") ?? null) {
      const text = squeeze(row.textContent);
      // The first row outwards with any text of its own is the student's.
      if (/\d/.test(text)) return text.includes(squeeze(who));
    }
    return false;
  };
  const wrong: string[] = [];
  for (const { id, who, value } of tasks) {
    const box = document.getElementById(id) as HTMLInputElement | null;
    // Another class or page size: this box belongs to another student now.
    if (!box || !isRowOf(box, who)) return { status: "changed" };
    const now = box.value.trim();
    // SGS shows 9 as 9.0.
    if (now !== value && !(now !== "" && Number(now) === Number(value))) wrong.push(id);
  }
  return { status: "checked", wrong };
}

/** Asks SGS to show the whole class. The page loads again. */
export function showAll(total: number): boolean {
  const size = document.querySelector<HTMLInputElement>('[id$="Pagination__PageSize"]');
  const button = document.querySelector<HTMLElement>('[id$="Pagination__PageSizeButton"]');
  if (!size || !button) return false;
  size.value = String(total);
  setTimeout(() => button.click(), 50);
  return true;
}

/** Colours SGS's own boxes, and takes away the colours from before. They also go when the layout that asked for them closes. */
export function colourBoxes(looks: { id: string; look: Look }[]): void {
  const NAME = "data-sgs-look";
  const clear = () => {
    document.getElementById("sgs-quicksync-look")?.remove();
    for (const box of document.querySelectorAll(`[${NAME}]`)) box.removeAttribute(NAME);
  };
  clear();
  if (!looks.length) return;
  for (const { id, look } of looks) document.getElementById(id)?.setAttribute(NAME, look);
  const style = document.createElement("style");
  style.id = "sgs-quicksync-look";
  // An outline takes no room, so the table does not move.
  const rule = (look: Look, back: string, line: string) =>
    `[${NAME}="${look}"]{background:${back}!important;border-color:transparent!important;border-radius:4px!important;outline:1px solid ${line}!important;outline-offset:-1px!important}`;
  style.textContent = rule("new", "#dafbe5", "#34a873") + rule("same", "#eff0f3", "#9298a4") + rule("old", "#fee9d0", "#ea8a3a") + rule("bad", "#fee3e7", "#e11d48");
  document.head.append(style);
  // The panel listens for this connection, so it breaks when the panel closes.
  const scope = globalThis as { sgsQuicksyncPort?: chrome.runtime.Port };
  if (scope.sgsQuicksyncPort || typeof chrome === "undefined") return;
  scope.sgsQuicksyncPort = chrome.runtime.connect({ name: "colours" });
  scope.sgsQuicksyncPort.onDisconnect.addListener(() => {
    scope.sgsQuicksyncPort = undefined;
    clear();
  });
}
