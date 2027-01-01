/** "" is บันทึกผลการเรียน, Q is คุณลักษณะอันพึงประสงค์ and L is การอ่าน คิดวิเคราะห์ และเขียน. */
export type Kind = "" | "Q" | "L";

/** `score` is false for a column that takes any text, such as Remark. */
export type Column = { field: string; name: string; score: boolean; max: number | null };
/** `saved` is what SGS loaded. `value` can differ when the teacher has typed since then. */
export type Box = { id: string; value: string; saved: string; locked: boolean; max: number | null };
export type Student = { no: string; id: string; name: string; who: string; boxes: Box[] };

/** What the open page holds. On the score page, `columns` are only the ticked ones. `place` is the open subject and group. */
export type PageRead =
  | { status: "other" }
  /** `chosen`: a group is chosen, but SGS lists no students in it. */
  | { status: "no-class"; chosen: boolean }
  | { status: "ok"; kind: Kind; place: string; columns: Column[]; students: Student[]; total: number; canSave: boolean };

/** One box to fill. `who` is the student's row as it was read, so that a changed page is noticed. */
export type Task = { id: string; value: string; before: string; who: string };
/** How a box in SGS looks before saving: to be filled, already the same, another score in it, or a score that cannot go in. */
export type Look = "new" | "same" | "old" | "bad";
export type CheckResult = { status: "waiting" } | { status: "changed" } | { status: "checked"; wrong: string[] };
