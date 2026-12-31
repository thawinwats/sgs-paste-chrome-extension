import type { Column, Kind, PageRead, Student, Task } from "./types";

export type Cell = { id: string; column: string; value: string; before: string; state: "new" | "same" | "blank" | "bad" };
/** `file` is the row in the copied cells, or null when the student is not in the file. */
export type Row = { no: string; id: string; name: string; file: number | null; cells: Cell[] };
export type Problem = { id: string; who: string; column: string; value: string; max: number | null };

/** `headings` are what the file calls each column, when it has a row of headings. */
type Filled = { kind: Kind; place: string; matched: boolean; columns: Column[]; headings: string[]; rows: Row[]; more: number };
export type Plan =
  | { status: "other" | "no-class" | "empty" | "no-save-button" }
  | { status: "few"; shown: number; total: number; copied: number }
  | { status: "columns"; kind: Kind; copied: number; ticked: string[] }
  | { status: "rows"; copied: number; shown: number }
  | { status: "wrong-class" }
  | { status: "duplicate"; id: string }
  | { status: "locked"; kind: Kind; column: string }
  | ({ status: "bad"; problems: Problem[] } & Filled)
  | ({ status: "ready"; tasks: Task[]; same: number; unsaved: Task[]; extra: string[]; noId: number } & Filled);

const NUMBER = /^\d+(\.\d+)?$/;
const clean = (cell: string) => cell.replace(/[๐-๙]/g, (digit) => String(digit.charCodeAt(0) - 0x0e50)).replace(/\s+/g, " ").trim();
/** Excel drops the zeros in front of an ID. */
const idKey = (id: string) => (/^\d+$/.test(id) ? id.replace(/^0+(?=\d)/, "") : "");

/** The column of the copied cells that holds student IDs, or -1. */
function findIds(rows: string[][], width: number, students: Student[]): number {
  const onPage = new Set(students.map(({ id }) => idKey(id)).filter((id) => id.length > 2));
  let best = { col: -1, hits: 0 };
  for (let col = 0; col < width; col++) {
    const cells = rows.map((row) => row[col] ?? "").filter(Boolean);
    const ids = cells.map(idKey).filter(Boolean);
    const hits = new Set(ids.filter((id) => onPage.has(id))).size;
    // Scores have at most three digits, so a column of longer numbers holds IDs even when none is on the page.
    const looksLikeIds = ids.length > 0 && ids.length >= cells.length * 0.6 && ids.every((id) => id.length > 3);
    if ((looksLikeIds || (hits > 0 && hits >= ids.length / 2)) && (best.col < 0 || hits > best.hits)) best = { col, hits };
  }
  return best.col;
}

/** The columns that hold scores: not the names, not the row numbers, not a remark at the end. */
function findScores(rows: string[][], width: number, idCol: number, want: number, exact: boolean): number[] {
  const cells = (col: number) => rows.map((row) => row[col] ?? "").filter(Boolean);
  const isText = (col: number) => cells(col).length > 0 && !cells(col).some((cell) => NUMBER.test(cell));
  const isCount = (col: number) =>
    rows.length > 3 && rows.every((row, at) => /^\d+$/.test(row[col] ?? "") && Number(row[col]) - Number(rows[0][col]) === at);

  let cols = Array.from({ length: width }, (_, col) => col).slice(idCol + 1);
  const firstText = cols.findIndex(isText);
  // Text after a score is a remark. Text before every score is the student's name.
  if (firstText >= 0 && cols.slice(0, firstText).every((col) => !cells(col).length || isCount(col))) {
    // A merged name leaves blank columns between its parts, so go on to the last text before a number.
    const numbers = cols.findIndex((col, at) => at > firstText && cells(col).length > 0 && !isText(col));
    const name = cols.slice(0, numbers < 0 ? undefined : numbers);
    cols = cols.slice(name.findLastIndex(isText) + 1);
  }
  while (cols.length && isText(cols[cols.length - 1])) cols.pop();
  const tooMany = () => cols.length > want;
  if (cols.length > 1 && isCount(cols[0]) && (tooMany() || !exact)) cols.shift();
  while (tooMany() && !cells(cols[cols.length - 1]).length) cols.pop();
  return cols;
}

/** Works out what goes where. Nothing is written here, and anything unclear stops the whole class. */
export function makePlan(page: PageRead, copied: string): Plan {
  if (page.status !== "ok") return { status: page.status };
  const { kind, place, columns, students, total } = page;

  // Blank lines and cells are kept: they are students or items without a score.
  const lines = copied.replace(/\r/g, "").split("\n");
  // Excel ends what it copies with a line break. Only an extra line is dropped, not a last student without a score.
  if (lines.length > students.length && lines[lines.length - 1] === "") lines.pop();
  const comma = kind !== "" && !copied.includes("\t") && copied.includes(",");
  let rows = lines.map((line) => line.split(comma ? "," : "\t").map(clean));
  const width = Math.max(...rows.map((row) => row.length));
  const anyText = columns.some(({ score }) => !score);
  const cellsOf = (row: string[]) => row.filter(Boolean);
  if (!rows.some((row) => (anyText ? cellsOf(row).length : row.some((cell) => /^\d/.test(cell))))) return { status: "empty" };

  const idCol = findIds(rows, width, students);
  const matched = idCol >= 0;
  /** Where each row was in the file, counted from 1. */
  let at = rows.map((_, index) => index + 1);
  let noId = 0;
  let heading: string[] = [];
  if (matched) {
    const first = rows.findIndex((row) => idKey(row[idCol] ?? ""));
    heading = rows.slice(0, first).findLast((row) => cellsOf(row).length > 1) ?? [];
    noId = rows.slice(first).filter((row) => cellsOf(row).length && !idKey(row[idCol] ?? "")).length;
    at = at.filter((n) => idKey(rows[n - 1][idCol] ?? ""));
  } else if (rows.length === students.length + 1 && cellsOf(rows[0]).length && !rows[0].some((cell) => NUMBER.test(cell))) {
    heading = rows[0];
    at = at.slice(1);
  }
  const all = rows;
  rows = at.map((n) => all[n - 1]);

  const byId = new Map(students.map((student, index) => [idKey(student.id), index]));
  const rowOf = new Map<number, number>();
  const extra: string[] = [];
  if (matched) {
    const seen = new Set<string>();
    for (const [index, row] of rows.entries()) {
      const id = idKey(row[idCol]);
      if (seen.has(id)) return { status: "duplicate", id: row[idCol] };
      seen.add(id);
      const student = byId.get(id);
      if (student === undefined) extra.push(row[idCol]);
      else rowOf.set(student, index);
    }
    if (extra.length && total > students.length) return { status: "few", shown: students.length, total, copied: rows.length };
    if (!rowOf.size) return { status: "wrong-class" };
  } else {
    if (rows.length > students.length && total > students.length) {
      return { status: "few", shown: students.length, total, copied: rows.length };
    }
    if (rows.length !== students.length) return { status: "rows", copied: rows.length, shown: students.length };
    for (const index of students.keys()) rowOf.set(index, index);
  }

  const free = Array.from({ length: width }, (_, col) => col).slice(idCol + 1);
  const from = anyText ? (matched ? free.slice(-columns.length) : free) : findScores(rows, width, idCol, columns.length, kind === "");
  if (!columns.length || !from.length || (kind ? from.length > columns.length : from.length !== columns.length)) {
    return { status: "columns", kind, copied: from.length, ticked: columns.map(({ name }) => name) };
  }
  const used = columns.slice(0, from.length);

  const tasks: Task[] = [];
  const problems: Problem[] = [];
  let locked = "";
  let same = 0;
  /** Traits and reading marks that are typed in already, but wait for the teacher to press Save. */
  const unsaved: Task[] = [];
  const list = students.map((student, index): Row => {
    const row = rowOf.get(index);
    const cells = used.map(({ name, score }, col): Cell => {
      const box = student.boxes[col];
      const value = row === undefined ? "" : (rows[row][from[col]] ?? "");
      const cell: Cell = { id: box?.id ?? "", column: name, value, before: box?.value.trim() ?? "", state: "blank" };
      if (!value) return cell;
      if (!box || box.locked) {
        locked ||= name;
        return cell;
      }
      if (score && (!(kind ? /^\d+$/ : NUMBER).test(value) || (box.max !== null && Number(value) > box.max))) {
        const isScore = NUMBER.test(value);
        problems.push({ id: box.id, who: student.no ? `เลขที่ ${student.no}` : `แถวที่ ${index + 1}`, column: name, value, max: isScore ? box.max : null });
        return { ...cell, state: "bad" };
      }
      // Skip only what SGS itself loaded: a value typed since then may not be saved yet.
      const equal = score ? cell.before !== "" && Number(cell.before) === Number(value) : cell.before === value;
      if (equal && box.value === box.saved) {
        same++;
        return { ...cell, state: "same" };
      }
      if (equal && kind) {
        unsaved.push({ id: box.id, value, before: box.value, who: student.who });
        return { ...cell, state: "same" };
      }
      tasks.push({ id: box.id, value, before: box.value, who: student.who });
      return { ...cell, before: equal ? "" : cell.before, state: "new" };
    });
    return { no: student.no || String(index + 1), id: student.id, name: student.name, file: row === undefined ? null : at[row], cells };
  });

  if (locked) return { status: "locked", kind, column: locked };
  const filled: Filled = { kind, place, matched, columns: used, headings: used.map((_, col) => heading[from[col]] ?? ""), rows: list, more: total - students.length };
  if (problems.length) return { status: "bad", problems, ...filled };
  if (tasks.length && !kind && !page.canSave) return { status: "no-save-button" };
  return { status: "ready", tasks, same, unsaved, extra, noId, ...filled };
}

/** A second try reads the page again. The scores from before the first try are still the old ones. */
export function keepOld<Next extends Filled>(next: Next, first: Filled): Next {
  const old = new Map(first.rows.flatMap(({ cells }) => cells.filter(({ state }) => state === "new").map(({ id, before }) => [id, before])));
  return { ...next, rows: next.rows.map((row) => ({ ...row, cells: row.cells.map((cell) => ({ ...cell, before: old.get(cell.id) ?? cell.before })) })) };
}

/** Whether filling took an old score away. SGS shows 9 as 9.0, which is the same. */
export const replacedOld = ({ rows }: Filled) =>
  rows.some(({ cells }) => cells.some(({ value, before }) => value && before && value !== before && Number(value) !== Number(before)));

/** The scores SGS had before, as cells that can be pasted into a file or read by us again. */
export const oldScores = ({ rows }: Filled) => rows.map(({ id, cells }) => [...(id ? [id] : []), ...cells.map(({ before }) => before)].join("\t")).join("\n");
