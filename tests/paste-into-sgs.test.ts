import { describe, expect, test } from "bun:test";
import { Window } from "happy-dom";
import { checkSaved } from "../src/utils/checkSaved";
import { messageFor, messageForCheck } from "../src/utils/messageFor";
import { type PasteResult, pasteIntoSgs } from "../src/utils/pasteIntoSgs";
import { boxId, type SgsPage, sgsPage } from "./sgs-page";

let changes: string[] = [];
let saves = 0;
/** Boxes the made-up SGS does not save, by the end of their id. */
let dropped: string[] = [];

/** The made-up SGS: its save button loads the page again with what it saved. */
function open(page: SgsPage) {
  const window = new Window();
  const scope = globalThis as unknown as Record<string, unknown>;
  scope.window = window;
  scope.document = window.document;
  scope.Event = window.Event;
  changes = [];
  saves = 0;
  dropped = [];
  const load = (saved = page.saved) => {
    window.document.body.innerHTML = sgsPage({ ...page, saved });
    const button = document.querySelector<HTMLElement>('[id$="SaveButton"]');
    button?.addEventListener("click", () => {
      // A save that was still on its way when the next test began.
      if (scope.window !== window) return;
      saves++;
      const next: Record<string, string> = { ...saved };
      for (const box of document.querySelectorAll<HTMLInputElement>('input[type="text"]')) {
        const [, row, field] = box.id.match(/_ctl(\d+)_(\w+)$/) ?? [];
        const key = `${Number(row)}_${field}`;
        if (box.value && !dropped.includes(key)) next[key] = /^\d+$/.test(box.value) ? `${box.value}.0` : box.value;
      }
      load(next);
    });
  };
  load();
  window.document.addEventListener("change", (event) => {
    changes.push((event.target as unknown as HTMLInputElement).id.split("_ctl").pop() ?? "");
  });
}
const paste = pasteIntoSgs;
/** Pastes, waits for the save, and returns what the popup says. */
async function pasteAndCheck(text: string) {
  const result = paste(text);
  if (result.status !== "saving") throw new Error(result.status);
  expect(checkSaved(result.expected)).toEqual({ status: "waiting" });
  await Bun.sleep(60);
  return messageForCheck(checkSaved(result.expected), result.expected.length, result.more);
}
const value = (kind: string, row: number, field: string) =>
  (document.getElementById(boxId(kind, row, field)) as HTMLInputElement).value;
const column = (kind: string, field: string, rows: number) => Array.from({ length: rows }, (_, row) => value(kind, row, field));

describe("score page", () => {
  const page: SgsPage = { kind: "", students: 3, ticked: ["S1"] };

  test("shows every score at once, then saves the page once and checks it", async () => {
    open(page);
    const done = pasteAndCheck("11\n12\n13");
    expect(column("", "S1", 3)).toEqual(["11", "12", "13"]);
    expect(await done).toMatchObject({ kind: "ok", text: expect.stringContaining("บันทึกครบ 3 ช่อง") });
    expect(column("", "S1", 3)).toEqual(["11.0", "12.0", "13.0"]);
    expect(saves).toBe(1);
    // SGS would answer a change with a save of its own for that box.
    expect(changes).toEqual([]);
  });

  test("fills the ticked columns in order", async () => {
    open({ ...page, ticked: ["S2", "Midterm"] });
    await pasteAndCheck("1\t15\n2\t16\n3\t17");
    expect(column("", "S2", 3)).toEqual(["1.0", "2.0", "3.0"]);
    expect(column("", "Midterm", 3)).toEqual(["15.0", "16.0", "17.0"]);
    expect(column("", "S1", 3)).toEqual(["", "", ""]);
  });

  test("ignores the line break Excel adds at the end", () => {
    open(page);
    expect(paste("11\r\n12\r\n13\r\n").status).toBe("saving");
    expect(column("", "S1", 3)).toEqual(["11", "12", "13"]);
  });

  test.each([
    ["first", "\n12\n13", ["9", "12", "13"]],
    ["last", "11\n12\n", ["11", "12", "7"]],
    ["last, from Excel", "11\r\n12\r\n\r\n", ["11", "12", "7"]],
  ])("a blank %s student keeps the old score and moves nobody", (_, text, expected) => {
    open({ ...page, saved: { "0_S1": "9", "2_S1": "7" } });
    paste(text);
    expect(column("", "S1", 3)).toEqual(expected);
  });

  test("skips a score SGS already has, but not one typed and maybe unsaved", () => {
    open({ ...page, saved: { "0_S1": "11.0" } });
    (document.getElementById(boxId("", 1, "S1")) as HTMLInputElement).value = "12";
    expect(paste("11\n12\n13")).toMatchObject({ status: "saving", same: 1, expected: [{ row: 2 }, { row: 3 }] });
  });

  test("still fills Remark with text", async () => {
    open({ ...page, ticked: ["Remark"] });
    expect(await pasteAndCheck("ร\n\nมส")).toMatchObject({ kind: "ok" });
    expect(column("", "Remark", 3)).toEqual(["ร", "", "มส"]);
  });

  test("names the scores SGS did not save", async () => {
    open(page);
    dropped = ["1_S1"];
    const message = await pasteAndCheck("11\n12\n13");
    expect(message.kind).toBe("error");
    expect(message.text).toContain("ไม่ได้บันทึก 1 จาก 3 ช่อง: แถวที่ 2 ช่อง 1");
  });

  test("does not say saved when another class is open afterwards", async () => {
    open(page);
    const result = paste("11\n12\n13");
    open({ ...page, first: 50, saved: { "0_S1": "11", "1_S1": "12", "2_S1": "13" } });
    await Bun.sleep(60);
    const check = checkSaved(result.status === "saving" ? result.expected : []);
    expect(check).toEqual({ status: "changed" });
    expect(messageForCheck(check, 3, 0).kind).toBe("error");
    expect(messageForCheck(null, 3, 0).kind).toBe("error");
  });
});

describe("nothing is written when something is wrong", () => {
  const page: SgsPage = { kind: "", students: 3, ticked: ["S1"], saved: { "0_S1": "9" } };
  const cases: [string, SgsPage, string, PasteResult][] = [
    ["over the full score", page, "11\n26\n13", { status: "over", row: 2, column: "1", value: "26", max: 25 }],
    ["a column SGS does not use", { ...page, ticked: ["S3"] }, "1\n1\n1", { status: "over", row: 1, column: "3", value: "1", max: 0 }],
    ["a fraction", page, "11\n12/20\n13", { status: "not-a-score", row: 2, column: "1", value: "12/20" }],
    ["a heading was copied", page, "เก็บ\n12\n13", { status: "not-a-score", row: 1, column: "1", value: "เก็บ" }],
    ["a negative score", page, "11\n-1\n13", { status: "not-a-score", row: 2, column: "1", value: "-1" }],
    ["too many rows", { ...page, total: 5 }, "1\n2\n3\n4\n5", { status: "rows", shown: 3, copied: 5, total: 5 }],
    ["too few rows", page, "1\n2", { status: "rows", shown: 3, copied: 2, total: 3 }],
    ["too many columns", page, "1\t2\n1\t2\n1\t2", { status: "columns", expected: 1, copied: 2 }],
    ["no column ticked", { ...page, ticked: [] }, "1\n2\n3", { status: "no-column" }],
    ["nothing copied", page, "\n", { status: "empty" }],
    ["no class chosen", { ...page, students: 0 }, "1", { status: "no-students" }],
    ["a mark above 3", { kind: "Q", students: 2 }, "3\n4", { status: "over", row: 2, column: "1", value: "4", max: 3 }],
    ["too many items", { kind: "L", students: 1 }, "1\t1\t1\t1\t1\t1", { status: "columns", expected: 5, copied: 6 }],
  ];
  test.each(cases)("%s", (_, page, text, expected) => {
    open(page);
    expect(paste(text)).toEqual(expected);
    expect(changes).toEqual([]);
    if (page.saved && page.students) expect(value("", 0, "S1")).toBe("9");
    expect(messageFor(expected)).toMatchObject({ kind: "error" });
  });

  test("no save button", () => {
    open(page);
    document.querySelector('[id$="SaveButton"]')?.remove();
    expect(paste("1\n2\n3")).toEqual({ status: "no-save-button" });
    expect(value("", 0, "S1")).toBe("9");
  });

  test("a locked column", () => {
    open(page);
    (document.getElementById(boxId("", 1, "S1")) as HTMLInputElement).disabled = true;
    expect(paste("1\n2\n3")).toEqual({ status: "locked", column: "1" });
    expect(value("", 0, "S1")).toBe("9");
  });
});

describe.each(["Q", "L"] as const)("%s page", (kind) => {
  test("a blank first student moves nobody", () => {
    open({ kind, students: 3 });
    expect(paste("\t\n3\t2\n2\t1")).toEqual({ status: "done", boxes: 4, same: 0, more: 0 });
    expect(column(kind, `${kind}1`, 3)).toEqual(["", "3", "2"]);
    expect(column(kind, `${kind}2`, 3)).toEqual(["", "2", "1"]);
    expect(changes).toHaveLength(4);
    expect(saves).toBe(0);
  });

  test("a blank first item moves nothing", () => {
    open({ kind, students: 2 });
    paste("\t3\n1\t2");
    expect(column(kind, `${kind}1`, 2)).toEqual(["", "1"]);
    expect(column(kind, `${kind}2`, 2)).toEqual(["3", "2"]);
  });

  test("says how many students are on the next pages", () => {
    open({ kind, students: 2, total: 21 });
    expect(messageFor(paste("3\n3")).text).toMatch(/กดปุ่มบันทึกของ SGS.*อีก 19 คน/);
  });
});
