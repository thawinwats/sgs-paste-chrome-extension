import { afterEach, describe, expect, test } from "bun:test";
import { Window } from "happy-dom";
import { isClear, keepOld, looksOf, needsConfirm, needsLook, makePlan, onlyEmpty, oldScores, type Plan, replacedOld } from "../src/core/plan";
import { say } from "../src/core/say";
import type { State } from "../src/core/use-sync";
import { checkPage, colourBoxes, fillPage, readPage, showAll } from "../src/page/in-page";
import { boxId, type SgsPage, sgsPage } from "./sgs-page";

let changes: string[] = [];
let saves = 0;
/** Boxes the made-up SGS does not save, by the end of their id. */
let dropped: string[] = [];

/** The made-up SGS: its save button loads the page again with what it saved. */
function open(page: SgsPage) {
  const window = new Window();
  const scope = globalThis as unknown as Record<string, unknown>;
  Object.assign(scope, { window, document: window.document, Event: window.Event });
  [changes, saves, dropped] = [[], 0, []];
  const load = (saved = page.saved) => {
    window.document.body.innerHTML = sgsPage({ ...page, saved });
    document.querySelector('[id$="SaveButton"]')?.addEventListener("click", () => {
      // A save that was still on its way when the next test began.
      if (scope.window !== window) return;
      saves++;
      const next: Record<string, string> = { ...saved };
      for (const box of document.querySelectorAll<HTMLInputElement>('input[id*="_ctl"][type="text"]')) {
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
afterEach(() => Bun.sleep(0));

const box = (kind: string, row: number, field: string) => document.getElementById(boxId(kind, row, field)) as HTMLInputElement;
const plan = (copied: string) => makePlan(readPage(), copied);
function ready(copied: string): Extract<Plan, { status: "ready" }> {
  const result = plan(copied);
  if (result.status !== "ready") throw new Error(JSON.stringify(result));
  return result;
}
/** Where each score would go: the end of the box's name and the score. */
const goes = (copied: string) => Object.fromEntries(ready(copied).tasks.map(({ id, value }) => [id.split("_ctl").pop(), value]));
const words = (result: Plan) => {
  const { title, lines } = say({ step: "plan", plan: result }, "panel");
  return [title, ...lines.map(({ text }) => text)].join(" | ");
};

// Made-up students: เลขที่ 1 has the ID 90001, and so on.
const page: SgsPage = { kind: "", students: 3, ticked: ["S1", "Midterm"] };

describe("matching by student ID", () => {
  test("8 traits go in the first 8 of SGS's 10 boxes, and the two blank columns are not missing marks", () => {
    open({ kind: "Q", students: 2 });
    const eight = ["90001", "90002"].map((id) => [id, ...Array(8).fill("3")].join("\t"));
    for (const copied of [eight.join("\n"), eight.map((row) => `${row}\t\t`).join("\n")]) {
      const result = ready(copied);
      expect(result.tasks.map(({ id }) => id.split("_ctl").pop())).toEqual(["00", "01"].flatMap((row) => [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `${row}_Q${n}`)));
      expect(result.rows.some((row) => needsLook(result, row))).toBe(false);
    }
  });

  test("the order in the file does not matter", () => {
    open(page);
    expect(goes("90003\t13\t3\n90001\t11\t1\n90002\t12\t2")).toEqual({
      "00_S1": "11", "00_Midterm": "1", "01_S1": "12", "01_Midterm": "2", "02_S1": "13", "02_Midterm": "3",
    });
  });

  const expected = { "00_S1": "11", "00_Midterm": "1", "01_S1": "12", "01_Midterm": "2", "02_S1": "13", "02_Midterm": "3" };
  test.each([
    ["names after the ID", "90001\tก ตัวอย่าง\t11\t1\n90002\tข ตัวอย่าง\t12\t2\n90003\tค ตัวอย่าง\t13\t3"],
    ["number, ID, title, first and last name", "1\t90001\tนาย\tก\tเอ\t11\t1\n2\t90002\tนาย\tข\tบี\t12\t2\n3\t90003\tนาย\tค\tซี\t13\t3"],
    ["merged name cells", "90001\tก\t\tเอ\t11\t1\n90002\tข\t\tบี\t12\t2\n90003\tค\t\tซี\t13\t3"],
    ["name before the ID", "1\tก\t90001\t11\t1\n2\tข\t90002\t12\t2\n3\tค\t90003\t13\t3"],
    ["a remark at the end", "90001\t11\t1\tดี\n90002\t12\t2\t\n90003\t13\t3\tดี"],
    ["headings and an average", "เลขประจำตัว\tชื่อ\tเก็บ\tกลางภาค\n\t\t25\t20\n90001\tก\t11\t1\n90002\tข\t12\t2\n90003\tค\t13\t3\n\tเฉลี่ย\t12\t2"],
    ["Thai digits and Excel's line breaks", "๙๐๐๐๑\t๑๑\t๑\r\n90002\t12\t2\r\n90003\t13\t3\r\n"],
    ["an empty column at the end", "90001\t11\t1\t\n90002\t12\t2\t\n90003\t13\t3\t"],
  ])("finds the scores: %s", (_, copied) => {
    open(page);
    expect(goes(copied)).toEqual(expected);
  });

  test("skips the number column after the ID", () => {
    open({ ...page, students: 5, ticked: ["S1"] });
    expect(goes([1, 2, 3, 4, 5].map((n) => `9000${n}\t${n}\t1${n}`).join("\n"))).toMatchObject({ "00_S1": "11", "04_S1": "15" });
  });

  test("scores that count up are still scores", () => {
    open({ ...page, students: 5, ticked: ["S1"] });
    expect(goes([1, 2, 3, 4, 5].map((n) => `9000${n}\t${n}`).join("\n"))).toMatchObject({ "00_S1": "1", "04_S1": "5" });
  });

  test("says who is not in the group, and who has no score", () => {
    open(page);
    const result = ready("90001\t11\t1\n90099\t12\t2\n90003\t\t");
    expect(result).toMatchObject({ extra: [{ row: 2, id: "90099" }], tasks: [{ value: "11" }, { value: "1" }] });
    expect(result.rows.map(({ file }) => file)).toEqual([1, null, 3]);
    expect(words(result)).toMatch(/มี 1 คนในไฟล์ที่ไม่อยู่ในกลุ่มนี้.*90099.*อาจเป็นเลขที่ 2 \(90002\)/);
    // The list shows a student who has no score.
    expect(needsLook(result, result.rows[2])).toBe(true);
  });

  test("tells about a row without an ID", () => {
    open(page);
    expect(words(ready("90001\t11\t1\n\t12\t2\n90003\t13\t3"))).toContain("ข้ามแถวที่ 2 เพราะไม่มีเลขประจำตัว");
  });

  test("a class on two pages of SGS", () => {
    open({ ...page, total: 5 });
    const file = (count: number) => Array.from({ length: count }, (_, n) => `9000${n + 1}\t1\t1`).join("\n");
    expect(plan(file(5))).toEqual({ status: "few", shown: 3, total: 5, copied: 5 });
    expect(words(ready(file(3)))).toContain("อีก 2 คนที่ SGS ไม่ได้แสดง");
  });

  test("another class, or the same student twice", () => {
    open(page);
    expect(plan("80001\t1\t1\n80002\t1\t1\n80003\t1\t1")).toEqual({ status: "wrong-class" });
    expect(plan("90001\t1\t1\n90001\t2\t2\n90003\t1\t1")).toEqual({ status: "duplicate", id: "90001" });
  });
});

describe("matching by row order", () => {
  test("fills the ticked columns in order", () => {
    open(page);
    expect(goes("11\t1\n12\t2\n13\t3\r\n")).toEqual({
      "00_S1": "11", "00_Midterm": "1", "01_S1": "12", "01_Midterm": "2", "02_S1": "13", "02_Midterm": "3",
    });
    expect(ready("11\t1\n12\t2\n13\t3").matched).toBe(false);
  });

  test("one heading row and a name column", () => {
    open(page);
    expect(goes("ชื่อ\tเก็บ\tกลางภาค\nก\t11\t1\nข\t12\t2\nค\t13\t3")).toMatchObject({ "00_S1": "11", "02_Midterm": "3" });
  });

  test.each([
    ["first", "\n12\n13", { "01_S1": "12", "02_S1": "13" }],
    ["last", "11\n12\n", { "00_S1": "11", "01_S1": "12" }],
    ["last, from Excel", "11\r\n12\r\n\r\n", { "00_S1": "11", "01_S1": "12" }],
  ])("a blank %s student moves nobody", (_, copied, expected) => {
    open({ ...page, ticked: ["S1"] });
    expect(goes(copied)).toEqual(expected);
  });

  test("skips a score SGS already has, but not one typed and maybe unsaved", () => {
    open({ ...page, ticked: ["S1"], saved: { "0_S1": "11.0" } });
    box("", 1, "S1").value = "12";
    expect(ready("11\n12\n13")).toMatchObject({ same: 1, tasks: [{ before: "12" }, { before: "" }] });
  });

  test("Remark takes text", () => {
    open({ ...page, ticked: ["Remark"] });
    expect(goes("ร\n\nมส")).toEqual({ "00_Remark": "ร", "02_Remark": "มส" });
  });
});

describe("stops before filling", () => {
  const one: SgsPage = { ...page, ticked: ["S1"] };
  test.each<[string, SgsPage, string, object]>([
    ["over the full score", one, "11\n26\n13", { status: "bad", problems: [{ who: "เลขที่ 2", column: "1", value: "26", max: 25 }] }],
    ["a column SGS does not use", { ...page, ticked: ["S3"] }, "1\n1\n1", { status: "bad" }],
    ["a fraction", one, "11\n12/20\n13", { status: "bad", problems: [{ who: "เลขที่ 2", column: "1", value: "12/20", max: null }] }],
    ["a negative score", one, "11\n-1\n13", { status: "bad" }],
    ["too few rows", one, "1\n2", { status: "rows", copied: 2, shown: 3 }],
    ["more rows than SGS shows", { ...one, total: 5 }, "1\n2\n3\n4\n5", { status: "few", shown: 3, total: 5, copied: 5 }],
    ["too many columns", one, "1\t2\n1\t2\n1\t2", { status: "columns", kind: "", copied: 2, ticked: ["1"] }],
    ["too few columns", page, "1\n1\n1", { status: "columns", kind: "", copied: 1, ticked: ["1", "กลางภาค"] }],
    ["no column ticked", { ...page, ticked: [] }, "1\n2\n3", { status: "columns", copied: 1, ticked: [] }],
    ["nothing copied", one, "\n", { status: "empty" }],
    ["something else copied", one, "สวัสดีครับ", { status: "empty" }],
    ["no class chosen", { ...page, students: 0, group: "** โปรดเลือก **" }, "1", { status: "no-class", chosen: false }],
    ["a class SGS has no list for yet", { kind: "Q", students: 0 }, "1", { status: "no-class", chosen: true }],
    ["a mark above 3", { kind: "Q", students: 2 }, "3\n4", { status: "bad", problems: [{ who: "เลขที่ 2", column: "1", value: "4", max: 3 }] }],
    ["too many items", { kind: "L", students: 1 }, "1\t1\t1\t1\t1\t1", { status: "columns", kind: "L", copied: 6 }],
  ])("%s", (_, page, copied, expected) => {
    open(page);
    const result = plan(copied);
    expect(result).toMatchObject(expected);
    expect(words(result)).not.toContain("undefined");
  });

  test("a locked column, no save button, and a page that is not for scores", () => {
    open(one);
    box("", 1, "S1").disabled = true;
    expect(plan("1\n2\n3")).toEqual({ status: "locked", kind: "", column: "1" });
    open(one);
    document.querySelector('[id$="SaveButton"]')?.remove();
    expect(plan("1\n2\n3")).toEqual({ status: "no-save-button" });
    document.body.innerHTML = "<p>หน้าหลัก</p>";
    expect(plan("1\n2\n3")).toEqual({ status: "other" });
  });
});

describe("filling and checking", () => {
  const one: SgsPage = { ...page, ticked: ["S1"] };

  test("fills all at once, saves once and reads the page again", async () => {
    open(one);
    const { tasks } = ready("11\n12\n13");
    expect(fillPage(tasks)).toBe(true);
    expect([0, 1, 2].map((row) => box("", row, "S1").value)).toEqual(["11", "12", "13"]);
    expect(checkPage(tasks)).toEqual({ status: "waiting" });
    await Bun.sleep(60);
    expect(checkPage(tasks)).toEqual({ status: "checked", wrong: [] });
    expect(saves).toBe(1);
    // SGS would answer a change with a save of its own for that box.
    expect(changes).toEqual([]);
  });

  test("names what SGS did not save, and then fills only that", async () => {
    open(one);
    dropped = ["1_S1"];
    const first = ready("11\n12\n13");
    fillPage(first.tasks);
    await Bun.sleep(60);
    const check = checkPage(first.tasks);
    expect(check).toEqual({ status: "checked", wrong: [boxId("", 1, "S1")] });
    expect(say({ step: "checked", plan: first, wrong: [boxId("", 1, "S1")] }, "panel")).toMatchObject({
      title: "SGS ไม่ได้บันทึก 1 จาก 3 ช่อง",
      lines: [{ text: expect.stringContaining("เลขที่ 2") }, { text: "อีก 2 ช่องบันทึกแล้ว" }],
    });
    expect(goes("11\n12\n13")).toEqual({ "01_S1": "12" });
  });

  test("writes nothing when another class is open, or a score was changed", async () => {
    open(one);
    const { tasks } = ready("11\n12\n13");
    open({ ...one, first: 50 });
    await Bun.sleep(1);
    expect(fillPage(tasks)).toBe(false);
    expect(checkPage(tasks)).toEqual({ status: "changed" });
    open(one);
    box("", 2, "S1").value = "5";
    expect(fillPage(tasks)).toBe(false);
    expect(box("", 0, "S1").value).toBe("");
  });

  test.each(["Q", "L"] as const)("the %s page is saved and checked too", async (kind) => {
    open({ kind, students: 3 });
    // The first student has no marks, and the first item of the third is blank.
    const { tasks } = ready("90001\t\t\n90002\t3\t2\n90003\t\t1");
    expect(fillPage(tasks)).toBe(true);
    expect(checkPage(tasks)).toEqual({ status: "waiting" });
    expect(changes).toEqual([`01_${kind}1`, `01_${kind}2`, `02_${kind}2`]);
    await Bun.sleep(60);
    expect(saves).toBe(1);
    expect(checkPage(tasks)).toEqual({ status: "checked", wrong: [] });
  });

  test("scores go in without a look only when there is nothing to answer", () => {
    const three = "90001\t11\n90002\t12\n90003\t13";
    open(one);
    expect(isClear(plan(three))).toBe(true);
    // No IDs is only a warning.
    const byOrder = ready("11\n12\n13");
    expect(isClear(byOrder)).toBe(true);
    expect(needsConfirm(byOrder)).toBe(false);
    for (const step of [{ step: "plan", plan: byOrder }, { step: "checked", plan: byOrder, wrong: [] }] satisfies State[])
      expect(say(step, "panel").lines).toContainEqual({ tone: "warn", text: expect.stringContaining("ไม่มีเลขประจำตัว") });
    // Too few rows, a student of another group, over the full score, another heading, nothing new.
    expect(isClear(plan("11\n12"))).toBe(false);
    expect(isClear(plan(`${three}\n90099\t9`))).toBe(false);
    expect(isClear(plan(three.replace("12", "26")))).toBe(false);
    expect(isClear(plan(`เลขประจำตัว\tปลายภาค\n${three}`))).toBe(false);
    open({ ...one, saved: { "1_S1": "6.0" } });
    expect(isClear(plan(three))).toBe(false);
    open({ ...one, saved: { "0_S1": "11.0", "1_S1": "12.0", "2_S1": "13.0" } });
    expect(isClear(plan(three))).toBe(false);
  });

  test("a score typed in our list goes in instead of the one in the file", () => {
    open({ ...one, students: 2 });
    const file = "90001\t26\n90002\t12";
    const first = plan(file);
    if (first.status !== "bad") throw new Error(first.status);
    const key = first.rows[0].cells[0].key;
    const type = (value: string) => makePlan(readPage(), file, { [key]: value });
    expect(type("27").status).toBe("bad");
    expect(type("๑๒.")).toMatchObject({ status: "ready", edited: 1, tasks: [{ value: "12" }, { value: "12" }] });
    expect(type("")).toMatchObject({ status: "ready", tasks: [{ value: "12" }] });
    const fixed = type("20");
    if (fixed.status !== "ready") throw new Error(fixed.status);
    expect(say({ step: "checked", plan: fixed, wrong: [] }, "panel").lines[1].text).toBe("แก้ในนี้ 1 ช่อง อย่าลืมแก้ในไฟล์ด้วย");
    // Only the student whose score was typed has nothing left to look at.
    expect(first.rows.map((row) => needsLook(first, row))).toEqual([true, false]);
    expect(fixed.rows.map((row) => needsLook(fixed, row))).toEqual([false, false]);
  });

  test("colours the boxes in SGS, and takes the colours away", () => {
    open({ ...one, students: 4, saved: { "1_S1": "12.0", "2_S1": "6.0" } });
    const looks = looksOf(plan("90001\t11\n90002\t12\n90003\t13\n90004\t26"));
    expect(looks.map(({ look }) => look)).toEqual(["new", "same", "old", "bad"]);
    const seen = () => [0, 1, 2, 3].map((row) => box("", row, "S1").getAttribute("data-sgs-look"));
    colourBoxes(looks);
    expect(seen()).toEqual(["new", "same", "old", "bad"]);
    colourBoxes(looks.slice(0, 1));
    expect(seen()).toEqual(["new", null, null, null]);
    colourBoxes([]);
    expect(seen()).toEqual([null, null, null, null]);
    expect(document.querySelector("style")).toBeNull();
  });

  test("the buttons say so when scores go in without a look", () => {
    expect(say({ step: "next" }, "panel", false, "now")).toMatchObject({ lines: [{ text: "คัดลอกคะแนนของกลุ่มนี้ แล้วกด “ลงคะแนนชุดต่อไป”" }], action: { label: "ลงคะแนนชุดต่อไป" } });
  });

  test("names the open class, the headings in the file and a student who is missing", () => {
    open(one);
    const result = ready("เลขประจำตัว\tชื่อ\tเก็บ 1\n90001\tก\t11\n90003\tค\t13");
    expect(result).toMatchObject({ place: "ค00001 วิชาตัวอย่าง · กลุ่ม 1", headings: ["เก็บ 1"] });
    expect(words(result)).toContain("เลขที่ 2 ไม่อยู่ในไฟล์");
  });

  test("names in a file without IDs give away a wrong order", () => {
    open(one);
    const [a, b, c] = [1, 2, 3].map((n) => `นักเรียนตัวอย่าง ${n}`);
    expect(plan(`${a}\t11\n${c}\t13\n${b}\t12`)).toMatchObject({ status: "order", wrong: [{ no: "2" }, { no: "3" }] });
    // Spelled differently, and with a title: only worth a look.
    expect(plan(`ด.ช.${a}\t11\nชื่ออื่น\t12\n${c}\t13`)).toMatchObject({ status: "ready", otherNames: ["2"] });
    // The class on every row is not a name.
    expect(plan("ม.1/1\t11\nม.1/1\t12\nม.1/1\t13")).toMatchObject({ status: "ready", otherNames: [] });
  });

  test("names, headings and blanks that do not fit are said before filling", () => {
    open(one);
    const name = (n: number) => `นักเรียนตัวอย่าง ${n}`;
    // Only the names and scores were sorted, not the IDs.
    expect(plan(`90001\t${name(2)}\t12\n90002\t${name(1)}\t11\n90003\t${name(3)}\t13`)).toMatchObject({ status: "order", matched: true });
    open({ ...one, ticked: ["S1", "Midterm"] });
    const swapped = ready("เลขประจำตัว\tปลายภาค\tช่อง 1\n90001\t11\t1\n90002\t12\t2\n90003\t13\t3");
    expect(swapped.clash).toEqual([{ heading: "ปลายภาค", column: "1" }, { heading: "ช่อง 1", column: "กลางภาค" }]);
    const gap = ready("90001\t11\t\n90002\t12\t2\n90003\t13\t3");
    expect(say({ step: "plan", plan: gap }, "table").lines[0].text).toContain("เว้นว่าง 1 ช่อง ที่เลขที่ 1");
    expect(gap.rows.map((row) => needsLook(gap, row))).toEqual([true, false, false]);
  });

  test("success still names who was left out", () => {
    open(one);
    const plan = ready("90001\t11\n90099\t12");
    const { title, lines } = say({ step: "checked", plan, wrong: [] }, "panel");
    expect(title).toBe("บันทึกครบ 1 คน (1 ช่อง)");
    expect(lines.map(({ text }) => text).join()).toContain("90099");
  });

  test("the old scores survive a second try and can be copied", async () => {
    open({ ...one, saved: { "0_S1": "5.0", "1_S1": "6.0" } });
    dropped = ["1_S1"];
    const first = ready("11\n12\n13");
    fillPage(first.tasks);
    await Bun.sleep(60);
    const second = keepOld(ready("11\n12\n13"), first);
    expect(second.tasks).toHaveLength(1);
    expect(replacedOld(second)).toBe(true);
    expect(oldScores(second)).toBe("90001\t5.0\n90002\t6.0\n90003\t");
    expect(say({ step: "checked", plan: second, wrong: [] }, "panel").title).toBe("บันทึกครบ 3 คน (3 ช่อง)");
  });

  test("only the empty boxes: old scores stay, also on a second try", async () => {
    open({ ...one, saved: { "0_S1": "5.0" } });
    dropped = ["2_S1"];
    const first = onlyEmpty(ready("11\n12\n13"));
    expect(first.tasks.map(({ value }) => value)).toEqual(["12", "13"]);
    expect(say({ step: "plan", plan: first }, "panel").title).toBe("พร้อมกรอก 2 ช่อง ให้ 2 คน");
    fillPage(first.tasks);
    await Bun.sleep(60);
    const second = keepOld(ready("11\n12\n13"), first);
    expect(second.tasks.map(({ value }) => value)).toEqual(["13"]);
    expect(replacedOld(second)).toBe(false);
    const { title, lines } = say({ step: "checked", plan: second, wrong: [] }, "panel");
    expect(title).toBe("บันทึกครบ 2 คน (2 ช่อง)");
    expect(lines.map(({ text }) => text).join()).toContain("เก็บคะแนนเดิมไว้ 1 ช่อง ที่เลขที่ 1");
  });

  test("a blank first item moves nothing", () => {
    open({ kind: "Q", students: 2 });
    expect(goes("\t3\n\t2")).toEqual({ "00_Q2": "3", "01_Q2": "2" });
    expect(goes("90001\t\t3\n90002\t\t2")).toEqual({ "00_Q2": "3", "01_Q2": "2" });
  });

  test("asks SGS for the whole class", async () => {
    open({ ...one, total: 25 });
    let pressed = 0;
    document.querySelector('[id$="PageSizeButton"]')?.addEventListener("click", () => pressed++);
    expect(showAll(25)).toBe(true);
    await Bun.sleep(60);
    expect(document.querySelector<HTMLInputElement>('[id$="PageSize"]')?.value).toBe("25");
    expect(pressed).toBe(1);
  });
});
