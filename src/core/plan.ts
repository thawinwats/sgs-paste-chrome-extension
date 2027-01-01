import type { Column, Kind, Look, PageRead, Student, Task } from "./types";

/** `key` names the box even when SGS loads the page again. `typed` is what the teacher put in our list instead of the score in the file. */
export type Cell = { id: string; key: string; column: string; value: string; typed?: string; before: string; state: "new" | "same" | "blank" | "bad" | "kept" };
/** Scores the teacher typed in our list, by the `key` of the cell. */
export type Edits = Record<string, string>;
/** `file` is the row in the copied cells, or null when the student is not in the file. `called` is the name in that row. */
export type Row = { no: string; id: string; name: string; file: number | null; called: string; cells: Cell[] };
/** A row of the file that goes nowhere, counted from 1. */
export type Skipped = { row: number; id: string; name: string };
export type Problem = { id: string; who: string; column: string; value: string; max: number | null };

/** `headings` are what the file calls each column, when it has a row of headings. */
type Filled = { kind: Kind; place: string; matched: boolean; columns: Column[]; headings: string[]; rows: Row[]; more: number; edited: number };
export type Plan =
  | { status: "other" | "empty" | "no-save-button" }
  | { status: "no-class"; chosen: boolean }
  | { status: "few"; shown: number; total: number; copied: number }
  | { status: "columns"; kind: Kind; copied: number; ticked: string[]; headings: string[]; example: string[] }
  | { status: "rows"; copied: number; shown: number }
  | { status: "wrong-class" }
  | { status: "order"; matched: boolean; wrong: { no: string; name: string; called: string }[] }
  | { status: "duplicate"; id: string }
  | { status: "locked"; kind: Kind; column: string }
  | ({ status: "bad"; problems: Problem[] } & Filled)
  | ({ status: "ready"; tasks: Task[]; same: number; extra: Skipped[]; noId: Skipped[]; otherNames: string[]; clash: { heading: string; column: string }[]; retry?: true; onlyEmpty?: true } & Filled);

export type Ready = Extract<Plan, { status: "ready" }>;

const NUMBER = /^\d+(\.\d+)?$/;
const clean = (cell: string) => cell.replace(/[๐-๙]/g, (digit) => String(digit.charCodeAt(0) - 0x0e50)).replace(/\s+/g, " ").trim();
/** Excel drops the zeros in front of an ID. */
const idKey = (id: string) => (/^\d+$/.test(id) ? id.replace(/^0+(?=\d)/, "") : "");

const LETTER = /\p{L}/u;
const TITLE = /^(เด็กชาย|เด็กหญิง|ด\.\s?ช\.|ด\.\s?ญ\.|นางสาว|น\.\s?ส\.|นาย|นาง)\s*/;
const nameWords = (name: string) => name.replace(TITLE, "").split(/\s+/).filter(Boolean);
/** The file may leave out the title or the family name. */
function isSameName(a: string, b: string): boolean {
  const [one, two] = [nameWords(a), nameWords(b)];
  return one.join("") === two.join("") || (Math.min(one.length, two.length) === 1 && one[0] === two[0]);
}

/** What a column heading says when it can only mean one thing, or "". */
function meaning(heading: string): string {
  if (/กลางภาค|midterm/i.test(heading)) return "กลางภาค";
  if (/ปลายภาค|final/i.test(heading)) return "ปลายภาค";
  return heading.match(/^(?:ช่อง(?:ที่)?\s*)?(\d+)$/)?.[1] ?? "";
}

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
  // SGS has 10 boxes for traits and schools use 8, so items that are blank for the whole class are not missing.
  while ((tooMany() || (!exact && cols.length > 1)) && !cells(cols[cols.length - 1]).length) cols.pop();
  return cols;
}

/** Works out what goes where. Nothing is written here, and anything unclear stops the whole class. */
export function makePlan(page: PageRead, copied: string, edits: Edits = {}): Plan {
  if (page.status !== "ok") return page;
  const { kind, place, columns, students, total } = page;

  // Blank lines and cells are kept: they are students or items without a score.
  const lines = copied.replace(/\r/g, "").split("\n");
  // Excel ends what it copies with a line break. Only an extra line is dropped, not a last student without a score.
  if (lines.length > students.length && lines[lines.length - 1] === "") lines.pop();
  const comma = kind !== "" && !copied.includes("\t") && copied.includes(",");
  const all = lines.map((line) => line.split(comma ? "," : "\t").map(clean));
  let rows = all;
  const width = Math.max(...rows.map((row) => row.length));
  const anyText = columns.some(({ score }) => !score);
  const cellsOf = (row: string[]) => row.filter(Boolean);
  if (!rows.some((row) => (anyText ? cellsOf(row).length : row.some((cell) => /^\d/.test(cell))))) return { status: "empty" };

  const idCol = findIds(rows, width, students);
  const matched = idCol >= 0;
  const nameIn = (row: string[]) => row.slice(0, Math.max(idCol + 4, 4)).filter((cell) => LETTER.test(cell)).join(" ");
  const skipped = (n: number): Skipped => ({ row: n, id: idCol >= 0 ? (all[n - 1][idCol] ?? "") : "", name: nameIn(all[n - 1]) });
  /** Where each row was in the file, counted from 1. */
  let at = rows.map((_, index) => index + 1);
  let noId: Skipped[] = [];
  let heading: string[] = [];
  if (matched) {
    const first = rows.findIndex((row) => idKey(row[idCol] ?? ""));
    heading = rows.slice(0, first).findLast((row) => cellsOf(row).length > 1) ?? [];
    noId = at.slice(first).filter((n) => cellsOf(rows[n - 1]).length && !idKey(rows[n - 1][idCol] ?? "")).map(skipped);
    at = at.filter((n) => idKey(rows[n - 1][idCol] ?? ""));
  } else if (rows.length === students.length + 1 && cellsOf(rows[0]).length && !rows[0].some((cell) => NUMBER.test(cell))) {
    heading = rows[0];
    at = at.slice(1);
  }
  rows = at.map((n) => all[n - 1]);

  const byId = new Map(students.map((student, index) => [idKey(student.id), index]));
  const rowOf = new Map<number, number>();
  const extra: Skipped[] = [];
  if (matched) {
    const seen = new Set<string>();
    for (const [index, row] of rows.entries()) {
      const id = idKey(row[idCol]);
      if (seen.has(id)) return { status: "duplicate", id: row[idCol] };
      seen.add(id);
      const student = byId.get(id);
      if (student === undefined) extra.push(skipped(at[index]));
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
    return {
      status: "columns",
      kind,
      copied: from.length,
      ticked: columns.map(({ name }) => name),
      headings: from.map((col) => heading[col] ?? "").filter(Boolean),
      example: from.map((col) => rows.find((row) => row[col])?.[col] ?? "").filter(Boolean),
    };
  }
  const used = columns.slice(0, from.length);

  // Names in the file can show that the rows, or only the IDs, are in the wrong order.
  const called = (row: number) => rows[row].slice(0, from[0]).filter((cell) => LETTER.test(cell)).join(" ");
  const inFile = students.map((_, index) => (rowOf.has(index) ? called(rowOf.get(index) as number) : ""));
  const other = students.flatMap(({ name }, index) => (name && inFile[index] && !isSameName(inFile[index], name) ? [index] : []));
  const toRow = (index: number) => ({ no: students[index].no || String(index + 1), name: students[index].name, called: inFile[index] });
  // A name that is spelled differently is only worth a look. One that belongs to someone else stops everything.
  const wrong = other.filter((index) => students.some(({ name }) => name && isSameName(inFile[index], name)));
  if (wrong.length) return { status: "order", matched, wrong: wrong.map(toRow) };
  // The same few words on every row are a class or a group, not names.
  const areNames = new Set(inFile.filter(Boolean)).size > inFile.filter(Boolean).length / 2;
  const otherNames = areNames ? other.map((index) => toRow(index).no) : [];
  const headings = from.map((col) => heading[col] ?? "");
  const clash = used.flatMap(({ name }, col) => (meaning(headings[col]) && meaning(name) && meaning(headings[col]) !== meaning(name) ? [{ heading: headings[col], column: name }] : []));

  const tasks: Task[] = [];
  const problems: Problem[] = [];
  let locked = "";
  let same = 0;
  let edited = 0;
  const list = students.map((student, index): Row => {
    const row = rowOf.get(index);
    const cells = used.map(({ name, field, score }, col): Cell => {
      const box = student.boxes[col];
      const inFile = row === undefined ? "" : (rows[row][from[col]] ?? "");
      const key = `${student.who}|${field}`;
      const typed: string | undefined = edits[key];
      // "12." is the start of 12.5, not a mistake.
      const value = typed === undefined ? inFile : clean(typed).replace(/^(\d+)\.$/, "$1");
      if (value !== inFile) edited++;
      const cell: Cell = { id: box?.id ?? "", key, column: name, value, typed, before: box?.value.trim() ?? "", state: "blank" };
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
      tasks.push({ id: box.id, value, before: box.value, who: student.who });
      return { ...cell, before: equal ? "" : cell.before, state: "new" };
    });
    return { no: student.no || String(index + 1), id: student.id, name: student.name, file: row === undefined ? null : at[row], called: inFile[index], cells };
  });

  if (locked) return { status: "locked", kind, column: locked };
  const filled: Filled = { kind, place, matched, columns: used, headings, rows: list, more: total - students.length, edited };
  if (problems.length) return { status: "bad", problems, ...filled };
  if (tasks.length && !page.canSave) return { status: "no-save-button" };
  return { status: "ready", tasks, same, extra, noId, otherNames, clash, ...filled };
}

/** A second try reads the page again. The scores from before the first try are still the old ones. */
export function keepOld(next: Ready, first: Ready): Ready {
  const old = new Map(first.rows.flatMap(({ cells }) => cells.filter(({ state }) => state === "new").map(({ id, before }) => [id, before])));
  // Only the boxes that were kept the first time: SGS can have stored something else in one we filled.
  const kept = new Set(first.rows.flatMap(({ cells }) => cells.filter(({ state }) => state === "kept").map(({ id }) => id)));
  const again = first.onlyEmpty ? onlyEmpty(next, kept) : next;
  return { ...again, retry: true, rows: again.rows.map((row) => ({ ...row, cells: row.cells.map((cell) => ({ ...cell, before: old.get(cell.id) ?? cell.before })) })) };
}

/**
 * A file whose names or headings do not fit SGS is confirmed by the teacher first.
 * One without IDs goes in by row order with only a warning: a different number of rows, or names in another order, stops it earlier.
 */
export const needsConfirm = ({ tasks, otherNames, clash, rows }: Ready) => tasks.length > 0 && (clash.length > 0 || otherNames.length > rows.length / 2);

/** Whether the scores can go in without the teacher looking first: nothing to answer, and nobody left out. */
export const isClear = (plan: Plan): plan is Ready =>
  plan.status === "ready" && plan.tasks.length > 0 && !needsConfirm(plan) && !plan.otherNames.length && !plan.extra.length && !plan.noId.length && !replacing(plan).length;

/** The boxes whose old score would be replaced. */
export const replacing = ({ rows }: Filled) =>
  rows.flatMap(({ no, cells }) => cells.filter(({ state, before }) => state === "new" && before).map((cell) => ({ no, ...cell })));

const lookOf = ({ state, before }: Cell): Look | null => (state === "blank" ? null : state === "kept" || (state === "new" && before) ? "old" : state);

/** The teacher should look at this student: a mistake, an old score, a missing score, or a name that is not the same. */
export const needsLook = (plan: Filled & { otherNames?: string[] }, { no, file, cells }: Row) =>
  file === null || !cells.every(({ value }) => value) || !!plan.otherNames?.includes(no) || cells.some((cell) => ["bad", "old"].includes(lookOf(cell) ?? ""));

/** The boxes to colour in SGS while the teacher looks at the scores. */
export const looksOf = (plan: Plan): { id: string; look: Look }[] =>
  plan.status !== "ready" && plan.status !== "bad"
    ? []
    : plan.rows.flatMap(({ cells }) =>
        cells.flatMap((cell) => {
          const look = lookOf(cell);
          return look ? [{ id: cell.id, look }] : [];
        }),
      );

/** The same plan, but every box that has a score already stays as it is. */
export function onlyEmpty(plan: Ready, kept = new Set(replacing(plan).map(({ id }) => id))): Ready {
  return {
    ...plan,
    onlyEmpty: true,
    tasks: plan.tasks.filter(({ id }) => !kept.has(id)),
    rows: plan.rows.map((row) => ({ ...row, cells: row.cells.map((cell) => (kept.has(cell.id) ? { ...cell, state: "kept" as const } : cell)) })),
  };
}

/** Whether filling took an old score away. SGS shows 9 as 9.0, which is the same. */
export const replacedOld = ({ rows }: Filled) =>
  rows.some(({ cells }) => cells.some(({ state, value, before }) => state !== "kept" && value && before && value !== before && Number(value) !== Number(before)));

/** The scores SGS had before, as cells that can be pasted into a file or read by us again. */
export const oldScores = ({ rows }: Filled) => rows.map(({ id, cells }) => [...(id ? [id] : []), ...cells.map(({ before }) => before)].join("\t")).join("\n");
