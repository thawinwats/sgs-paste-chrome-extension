import { afterEach, describe, expect, test } from "bun:test";
import { Window } from "happy-dom";
import { messageFor } from "../src/utils/messageFor";
import { type PasteResult, pasteIntoSgs } from "../src/utils/pasteIntoSgs";
import { boxId, type SgsPage, sgsPage } from "./sgs-page";

let changes: string[] = [];

function open(page: SgsPage) {
  const window = new Window();
  const scope = globalThis as unknown as Record<string, unknown>;
  scope.window = window;
  scope.document = window.document;
  scope.Event = window.Event;
  changes = [];
  window.document.body.innerHTML = sgsPage(page);
  // SGS saves a box when it reports a change.
  window.document.addEventListener("change", (event) => {
    const box = event.target as unknown as HTMLInputElement;
    changes.push(box.id.split("_ctl").pop() ?? "");
    // The percentage beside the scores moves with every score.
    for (const percent of document.querySelectorAll(".percent")) percent.textContent = `${changes.length}%`;
  });
}
const paste = (text: string) => pasteIntoSgs(text, 0);
const value = (kind: string, row: number, field: string) =>
  (document.getElementById(boxId(kind, row, field)) as HTMLInputElement).value;
const column = (kind: string, field: string, rows: number) => Array.from({ length: rows }, (_, row) => value(kind, row, field));
const banner = () => document.getElementById("sgs-quicksync-status")?.shadowRoot?.textContent ?? "";
async function settled() {
  while (document.getElementById("sgs-quicksync-status")?.dataset.running === "true") await Bun.sleep(1);
}
afterEach(settled);

describe("score page", () => {
  const page: SgsPage = { kind: "", students: 3, ticked: ["S1"] };

  test("reports a change for every score, so SGS saves it", async () => {
    open(page);
    expect(paste("11\n12\n13")).toEqual({ status: "started", boxes: 3, same: 0, seconds: 0 });
    await settled();
    expect(column("", "S1", 3)).toEqual(["11", "12", "13"]);
    expect(changes).toEqual(["00_S1", "01_S1", "02_S1"]);
    expect(banner()).toContain("กรอกแล้ว 3 ช่อง");
  });

  test("fills the ticked columns in order", async () => {
    open({ ...page, ticked: ["S2", "Midterm"] });
    paste("1\t15\n2\t16\n3\t17");
    await settled();
    expect(column("", "S2", 3)).toEqual(["1", "2", "3"]);
    expect(column("", "Midterm", 3)).toEqual(["15", "16", "17"]);
    expect(column("", "S1", 3)).toEqual(["", "", ""]);
  });

  test("ignores the line break Excel adds at the end", async () => {
    open(page);
    expect(paste("11\r\n12\r\n13\r\n").status).toBe("started");
    await settled();
    expect(column("", "S1", 3)).toEqual(["11", "12", "13"]);
  });

  test.each([
    ["first", "\n12\n13", ["9", "12", "13"]],
    ["last", "11\n12\n", ["11", "12", "7"]],
    ["last, from Excel", "11\r\n12\r\n\r\n", ["11", "12", "7"]],
  ])("a blank %s student keeps the old score and moves nobody", async (_, text, expected) => {
    open({ ...page, saved: { "0_S1": "9", "2_S1": "7" } });
    paste(text);
    await settled();
    expect(column("", "S1", 3)).toEqual(expected);
  });

  test("skips a score SGS already has, but not one typed and maybe unsaved", async () => {
    open({ ...page, saved: { "0_S1": "11.0" } });
    (document.getElementById(boxId("", 1, "S1")) as HTMLInputElement).value = "12";
    expect(paste("11\n12\n13")).toMatchObject({ boxes: 2, same: 1 });
    await settled();
    expect(changes).toEqual(["01_S1", "02_S1"]);
  });

  test("still fills Remark with text", async () => {
    open({ ...page, ticked: ["Remark"] });
    paste("ร\n\nมส");
    await settled();
    expect(column("", "Remark", 3)).toEqual(["ร", "", "มส"]);
  });

  test("stops when the class changes while filling", async () => {
    open(page);
    pasteIntoSgs("11\n12\n13", 5);
    const table = document.getElementById("scores") as HTMLElement;
    const next = document.createElement("div");
    next.innerHTML = sgsPage({ ...page, first: 50 });
    table.innerHTML = (next.querySelector("#scores") as HTMLElement).innerHTML;
    await settled();
    expect(column("", "S1", 3)).toEqual(["", "", ""]);
    expect(banner()).toContain("หน้า SGS เปลี่ยนไป");
  });

  test("the stop button stops it, and a second paste waits its turn", async () => {
    open(page);
    pasteIntoSgs("11\n12\n13", 5);
    expect(paste("1\n2\n3")).toEqual({ status: "busy" });
    document.getElementById("sgs-quicksync-status")?.shadowRoot?.querySelector("button")?.click();
    await settled();
    expect(column("", "S1", 3)).toEqual(["11", "", ""]);
    expect(banner()).toContain("กรอกไป 1 จาก 3 ช่อง");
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
    expect(paste("\t\n3\t2\n2\t1")).toEqual({ status: "done", boxes: 4, same: 0, seconds: 0 });
    expect(column(kind, `${kind}1`, 3)).toEqual(["", "3", "2"]);
    expect(column(kind, `${kind}2`, 3)).toEqual(["", "2", "1"]);
    expect(changes).toHaveLength(4);
    expect(banner()).toContain("กดปุ่มบันทึกของ SGS");
  });

  test("a blank first item moves nothing", () => {
    open({ kind, students: 2 });
    paste("\t3\n1\t2");
    expect(column(kind, `${kind}1`, 2)).toEqual(["", "1"]);
    expect(column(kind, `${kind}2`, 2)).toEqual(["3", "2"]);
  });

  test("says how many students are on the next pages", () => {
    open({ kind, students: 2, total: 21 });
    paste("3\n3");
    expect(banner()).toContain("อีก 19 คน");
  });
});
