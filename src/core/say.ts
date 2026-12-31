import { type Plan, replacing, type Row, type Skipped } from "./plan";
import type { Layout } from "./settings";
import type { Notice, State } from "./use-sync";

/** `box` is the box in SGS that the line is about. */
export type Line = { tone?: "warn" | "err"; text: string; box?: string };
type Does = "read" | "fill" | "again" | "show-all" | "next";
/** `action` is the main button: what it says, and what pressing it does. `place` is the open class. `help` offers the guide. */
export type Say = {
  tone?: "good" | "warn" | "err";
  title: string;
  place?: string;
  lines: Line[];
  action?: { label: string; does: Does; quiet?: true };
  second?: { label: string; does: Does };
  help?: true;
};

const FIXED = { label: "แก้แล้ว อ่านอีกครั้ง", does: "read" } as const;
const READ = { label: "อ่านคะแนนที่คัดลอก", does: "read" } as const;
const some = (list: string[], unit = "คน") => (list.length > 4 ? `${list.slice(0, 4).join(", ")} และอีก ${list.length - 4} ${unit}` : list.join(", "));
const keptIn = ({ rows }: { rows: Row[] }) => rows.flatMap(({ no, cells }) => cells.filter(({ state }) => state === "kept").map(({ id }) => ({ no, id })));
const sayKept = (plan: { rows: Row[] }) => {
  const kept = keptIn(plan);
  return `เก็บคะแนนเดิมไว้ ${kept.length} ช่อง ที่เลขที่ ${some([...new Set(kept.map(({ no }) => no))])}`;
};
/** Boxes left blank for a student who has other scores. */
function gapsOf({ rows }: { rows: Row[] }) {
  const counts = rows.filter(has).map(({ no, cells }) => ({ no, count: cells.filter(({ value }) => !value).length }));
  const found = counts.filter(({ count }) => count);
  return { count: found.reduce((sum, { count }) => sum + count, 0), who: found.map(({ no }) => no) };
}
const has = (row: Row) => row.cells.some(({ value }) => value);
const more = (count: number): Line[] => (count > 0 ? [{ tone: "warn", text: `ยังมีนักเรียนอีก ${count} คนที่ SGS ไม่ได้แสดงในหน้านี้` }] : []);

const NOTICES: Record<Notice, string> = {
  changed: "หน้า SGS เปลี่ยนไประหว่างนี้ ยังไม่ได้กรอกอะไร ตรวจแล้วกดอีกครั้ง",
  "not-all": "SGS ยังแสดงไม่ครบ ลองเปลี่ยนจำนวนต่อหน้าใน SGS เอง",
  "same-copy": "ยังเป็นคะแนนชุดเดิม ถ้าจะกรอกชุดใหม่ ให้คัดลอกจากไฟล์อีกครั้งก่อน",
  still: "ตรวจแล้ว ยังเหมือนเดิม",
  "not-saved": "ตรวจแล้ว ยังไม่ได้กดบันทึกใน SGS",
};
/** The small window closes when the teacher clicks in SGS, and the bar goes when SGS `loads` another class. Their buttons are gone by then. */
const press = (layout: Layout, button: string, loads = false) => (layout === "popup" || (loads && layout === "table") ? "กดไอคอน SGS QuickSync อีกครั้ง" : `กด “${button}”`);
const whoIs = ({ row, id, name }: Skipped) => `แถวที่ ${row} ${[name, id && `(${id})`].filter(Boolean).join(" ")}`.trim();
const showRest = ({ rows, more }: Extract<Plan, { status: "ready" }>) => (more > 0 ? ({ label: `แสดงครบ ${rows.length + more} คน`, does: "show-all" } as const) : undefined);
const SLOW: Line = { tone: "warn", text: "SGS ยังตอบช้า อย่าเพิ่งปิดหน้านี้" };

/** The marks are typed in, and only the teacher can save them. The small window cannot wait for that. */
const sayUnsaved = (boxes: number, layout: Layout): Say => ({
  tone: "warn",
  title: `กรอกแล้ว ${boxes} ช่อง ยังไม่ได้บันทึก`,
  lines: [
    { tone: "warn", text: "กดปุ่มบันทึกของ SGS ที่มีกรอบสีม่วง ก่อนออกจากหน้านี้" },
    { text: layout === "popup" ? "บันทึกแล้วกดไอคอน SGS QuickSync อีกครั้งเพื่อตรวจ" : "เมื่อครูกดบันทึกแล้ว เราจะตรวจทุกช่องให้เอง" },
  ],
  action: { label: "ตรวจอีกครั้ง", does: "again", quiet: true },
});

function sayPlan(plan: Plan, layout: Layout, replaces: boolean): Say {
  switch (plan.status) {
    case "other":
      return {
        title: "เปิดหน้าบันทึกคะแนนใน SGS ก่อน",
        lines: [{ text: "ใช้ได้กับ 3 หน้า: ผลการเรียน คุณลักษณะอันพึงประสงค์ และการอ่าน คิดวิเคราะห์ และเขียน" }],
        help: true,
      };
    case "no-class":
      // SGS lists nobody on the traits page until the teacher has pressed its own create button.
      if (plan.chosen)
        return {
          title: "SGS ยังไม่มีรายชื่อในกลุ่มนี้",
          lines: [{ text: "ตรวจชั้น วิชา และกลุ่ม ถ้าถูกแล้ว กดปุ่ม “สร้าง” ของ SGS ที่อยู่ข้างช่องรายวิชา" }, { text: `เมื่อรายชื่อขึ้นแล้ว ${press(layout, READ.label, true)}` }],
          action: READ,
        };
      return { title: "เลือกวิชาและกลุ่มใน SGS ก่อน", lines: [{ text: `เมื่อรายชื่อนักเรียนขึ้นแล้ว ${press(layout, READ.label, true)}` }], action: READ };
    case "empty":
      return { title: "คัดลอกคะแนนจากไฟล์ก่อน", lines: [{ text: "เปิด Excel หรือ Google Sheets เลือกคะแนนทั้งห้อง แล้วคัดลอก" }], action: READ, help: true };
    case "no-save-button":
      return { title: "ไม่พบปุ่มบันทึกของ SGS", lines: [{ tone: "err", text: "โหลดหน้า SGS ใหม่ แล้วลองอีกครั้ง ยังไม่ได้กรอกอะไร" }], action: READ };
    case "few":
      return {
        title: `SGS แสดงแค่ ${plan.shown} จาก ${plan.total} คน`,
        lines: [{ text: `คัดลอกมา ${plan.copied} คน ต้องแสดงให้ครบก่อนจึงจะกรอกได้` }],
        action: { label: `แสดงครบ ${plan.total} คน`, does: "show-all" },
      };
    case "columns": {
      const { copied, ticked, kind, headings, example } = plan;
      const found: Line = { text: headings.length ? `ในไฟล์: ${headings.join(", ")}` : `แถวแรกในไฟล์: ${example.join(", ")}` };
      const off = Math.abs(copied - ticked.length);
      if (!copied) return { title: "ไม่พบช่องคะแนนในที่คัดลอกมา", lines: [{ text: "เลือกให้ถึงช่องคะแนน แล้วคัดลอกใหม่" }], action: READ };
      if (kind) return { title: `คัดลอกมา ${copied} ช่อง แต่หน้านี้มี ${ticked.length} ข้อ`, lines: [found, { text: "คัดลอกเฉพาะคะแนนรายข้อ เริ่มจากข้อ 1" }], action: READ };
      const now = ticked.length ? `ติ๊กหัวช่องใน SGS ไว้ ${ticked.length} ช่อง คือ ${ticked.join(", ")}` : "ยังไม่ได้ติ๊กหัวช่องใน SGS";
      const fix = copied > ticked.length ? "ติ๊กช่องใน SGS เพิ่ม หรือคัดลอกเฉพาะช่องที่จะกรอก" : "เอาติ๊กช่องที่ไม่ใช้ออก";
      return {
        title: copied > ticked.length ? `เลือกช่องใน SGS อีก ${off} ช่อง` : `เลือกช่องใน SGS เกินมา ${off} ช่อง`,
        lines: [{ text: `คัดลอกมา ${copied} ช่อง แต่${now}` }, found, { text: `${fix} แล้ว${press(layout, FIXED.label)}` }],
        action: FIXED,
      };
    }
    case "rows":
      return {
        title: "จำนวนคนไม่ตรงกับ SGS",
        lines: [{ tone: "err", text: `คัดลอกมา ${plan.copied} แถว แต่ SGS มี ${plan.shown} คน` }, { text: "คัดลอกเลขประจำตัวมาด้วย จะจับคู่ให้เอง หรือคัดลอกให้ครบทุกคน คนที่ไม่มีคะแนนให้เว้นว่าง" }],
        action: READ,
      };
    case "wrong-class":
      return {
        title: "ไฟล์นี้ไม่ใช่ของกลุ่มที่เปิดอยู่",
        lines: [{ tone: "err", text: "ไม่มีเลขประจำตัวในไฟล์ตรงกับหน้า SGS เลย" }, { text: `เปิดกลุ่มให้ตรงกับไฟล์ หรือคัดลอกจากไฟล์ของกลุ่มนี้ แล้ว${press(layout, FIXED.label, true)}` }],
        action: FIXED,
      };
    case "order":
      return {
        tone: "err",
        title: plan.matched ? "ชื่อกับเลขประจำตัวในไฟล์ไม่ตรงกัน" : "ลำดับในไฟล์ไม่ตรงกับ SGS",
        lines: [
          ...plan.wrong.slice(0, 3).map(({ no, name, called }): Line => ({ tone: "err", text: `เลขที่ ${no} ใน SGS คือ ${name} แต่ในไฟล์เป็น ${called}` })),
          { text: `${plan.wrong.length > 3 ? `และอีก ${plan.wrong.length - 3} คน ` : ""}${plan.matched ? "อาจเรียงไฟล์ไม่ครบทุกคอลัมน์ แก้ในไฟล์ แล้วคัดลอกใหม่" : "คัดลอกเลขประจำตัวมาด้วย จะจับคู่ให้เอง หรือเรียงไฟล์ตามเลขที่ใน SGS"}` },
        ],
        action: READ,
      };
    case "duplicate":
      return { title: "มีเลขประจำตัวซ้ำในไฟล์", lines: [{ tone: "err", text: `เลขประจำตัว ${plan.id} มีมากกว่าหนึ่งแถว แก้ในไฟล์ แล้วคัดลอกใหม่` }], action: READ };
    case "locked":
      if (plan.kind) {
        return {
          title: `SGS ยังไม่เปิดให้กรอกข้อ ${plan.column}`,
          lines: [{ text: "ถามฝ่ายวิชาการว่าเปิดให้กรอกหรือยัง" }],
          action: { label: "เปิดแล้ว ตรวจอีกครั้ง", does: "again" },
        };
      }
      return {
        title: `ช่อง ${plan.column} ยังพิมพ์ใน SGS ไม่ได้`,
        lines: [{ text: "ติ๊กหัวช่องอีกครั้ง หรือถามฝ่ายวิชาการว่าเปิดให้กรอกหรือยัง" }],
        action: { label: "แก้แล้ว ตรวจอีกครั้ง", does: "again" },
      };
    case "bad": {
      const unit = plan.kind ? "ข้อ" : "ช่อง";
      const lines = plan.problems.slice(0, 3).map(({ id, who, column, value, max }): Line => ({
        tone: "err",
        box: id,
        text: max === null ? `${who} ${unit} ${column} เป็น “${value}” ซึ่งใส่เป็นคะแนนไม่ได้` : `${who} ${unit} ${column} ได้ ${value} แต่คะแนนเต็ม ${max}`,
      }));
      return {
        tone: "err",
        place: plan.place,
        title: `ยังไม่ได้กรอก มี ${plan.problems.length} ช่องต้องแก้`,
        lines: [...lines, ...(plan.problems.some(({ max }) => max === null) ? [{ text: "ถ้ายังไม่มีคะแนน ให้เว้นว่าง ไม่ต้องใส่ 0" }] : []), { text: `${plan.problems.length > 3 ? `และอีก ${plan.problems.length - 3} ช่อง ` : ""}แก้ในไฟล์ แล้วคัดลอกใหม่` }],
        action: { label: "อ่านคะแนนที่คัดลอกใหม่", does: "read" },
      };
    }
    case "ready": {
      const { tasks, rows, same, extra, noId, otherNames, clash, matched } = plan;
      if (!tasks.length && plan.unsaved.length) return sayUnsaved(plan.unsaved.length, layout);
      if (!tasks.length) {
        return {
          tone: same ? "good" : undefined,
          place: plan.place,
          title: same ? "คะแนนตรงกับใน SGS อยู่แล้ว" : "ไม่มีคะแนนที่ต้องกรอก",
          lines: [{ text: same ? `ตรงกันทั้ง ${same} ช่อง ไม่ต้องกรอกเพิ่ม` : "ช่องคะแนนที่คัดลอกมาว่างทั้งหมด" }, ...more(plan.more)],
          action: { label: "อ่านคะแนนชุดต่อไป", does: "next" },
          second: showRest(plan),
        };
      }
      const people = rows.filter(({ cells }) => cells.some(({ state }) => state === "new")).length;
      const missing = rows.filter(({ file }) => file === null).map(({ no }) => no);
      const blank = rows.filter((row) => row.file !== null && !has(row)).map(({ no }) => no);
      const replaced = replacing(plan);
      const old = [...new Set(replaced.map(({ no }) => no))];
      const lines: Line[] = [];
      const fillLabel = plan.kind ? "กรอก" : "กรอกและบันทึก";
      for (const { heading, column } of clash) lines.push({ tone: "warn", text: `หัวช่องไม่ตรงกัน: “${heading}” ในไฟล์จะลงช่อง ${column} ใน SGS` });
      const typo = extra.length === 1 && missing.length === 1 ? rows.find(({ no }) => no === missing[0]) : undefined;
      if (typo) lines.push({ tone: "warn", text: `${whoIs(extra[0])} ไม่มีในหน้า SGS อาจเป็นเลขที่ ${typo.no} (${typo.id}) ที่พิมพ์เลขผิด จะข้ามไว้ก่อน` });
      else if (extra.length) lines.push({ tone: "warn", text: `${some(extra.map(whoIs))} ไม่มีในหน้า SGS จะข้าม${extra.length > 1 ? "คนเหล่านี้" : "คนนี้"}` });
      if (!matched) lines.push({ tone: "warn", text: "ไฟล์นี้ไม่มีเลขประจำตัว จะใส่ตามลำดับแถว ตรวจสองคนนี้กับไฟล์ก่อน" });
      if (otherNames.length) lines.push({ tone: "warn", text: `ชื่อในไฟล์ไม่เหมือนใน SGS ที่เลขที่ ${some(otherNames)} ตรวจว่า${matched ? "เรียงไฟล์ครบทุกคอลัมน์" : "เป็นคนเดียวกัน"}` });
      if (missing.length && !typo) lines.push({ tone: "warn", text: `เลขที่ ${some(missing)} ไม่อยู่ในไฟล์ ตรวจว่าพิมพ์เลขประจำตัวผิดหรือไม่` });
      if (blank.length) lines.push({ text: `เลขที่ ${some(blank)} ไม่มีคะแนน จะไม่เปลี่ยน` });
      const gaps = gapsOf(plan);
      if (plan.onlyEmpty) lines.unshift({ text: sayKept(plan), box: keptIn(plan)[0].id });
      if (gaps.count) lines.push({ text: `เว้นว่าง ${gaps.count} ช่อง ที่เลขที่ ${some(gaps.who)} จะไม่เปลี่ยน` });
      // On the table the scores are already drawn in their columns.
      if (layout !== "table" && !plan.kind && plan.columns.length > 1 && !plan.headings.some(Boolean)) lines.push({ text: `คะแนนลงช่อง ${plan.columns.map(({ name }) => name).join(", ")} จากซ้ายไปขวา` });
      // The bar has no list whose columns could show the headings.
      if (layout === "table" && !plan.kind && !clash.length && plan.headings.some(Boolean)) {
        lines.push({ text: plan.columns.map(({ name }, col) => `“${plan.headings[col] || "ไม่มีหัว"}” ลงช่อง ${name}`).join(", ") });
      }
      if (noId.length) lines.push({ tone: "warn", text: `ข้าม${some(noId.map(whoIs), "แถว")} เพราะไม่มีเลขประจำตัว` });
      if (replaced.length) {
        // The other layouts show the old score beside the new one in the list.
        const each = replaced.map(({ no, before, value }) => `เลขที่ ${no}: ${before} เป็น ${value}`);
        const where = layout === "table" ? some(each, "ช่อง") : `ที่เลขที่ ${some(old)}`;
        lines.unshift({ tone: "warn", text: `มีคะแนนเดิม ${replaced.length} ช่อง ${where}`, box: replaced[0].id });
      }
      if (matched && !lines.some(({ tone }) => tone)) lines.unshift({ text: "จับคู่ด้วยเลขประจำตัวแล้ว" });
      return {
        tone: extra.length ? "warn" : undefined,
        place: plan.place,
        second: showRest(plan),
        title: extra.length ? `มี ${extra.length} คนในไฟล์ที่ไม่อยู่ในกลุ่มนี้` : `พร้อมกรอก ${tasks.length} ช่อง ให้ ${people} คน`,
        lines: [...lines, ...more(plan.more)],
        action: { label: extra.length ? `${fillLabel} ${people} คนที่ตรงกัน` : replaces && replaced.length ? `${fillLabel} (แทน ${replaced.length} ช่อง)` : plan.kind ? "กรอกคะแนน" : fillLabel, does: "fill" },
      };
    }
  }
}

/** What the teacher reads in every layout, and what the main button does. */
export function say(state: State, layout: Layout, replaces = false): Say {
  switch (state.step) {
    case "reading":
      return { title: "กำลังอ่านหน้า SGS", lines: [] };
    case "blocked":
      return { title: "ยังอ่านหน้านี้ไม่ได้", lines: [{ text: "เปิดหน้าบันทึกคะแนนใน SGS แล้วกดไอคอน SGS QuickSync" }], help: true };
    case "next":
      return {
        title: "เปิดกลุ่มใหม่แล้ว",
        lines: [{ text: `คัดลอกคะแนนของกลุ่มนี้ แล้ว${press(layout, "อ่านคะแนนชุดต่อไป")}` }],
        action: { label: "อ่านคะแนนชุดต่อไป", does: "next" },
      };
    case "no-clipboard":
      return {
        tone: "err",
        title: "อ่านคะแนนที่คัดลอกไม่ได้",
        lines: [{ text: `คลิกใน${layout === "panel" ? "แผงนี้" : layout === "table" ? "แถบนี้" : "หน้าต่างนี้"}หนึ่งครั้ง แล้วกดอีกครั้ง ถ้ายังไม่ได้ ให้คัดลอกใหม่` }],
        action: READ,
        help: true,
      };
    case "showing":
      return { title: "กำลังแสดงนักเรียนให้ครบ", lines: [state.slow ? SLOW : { text: "หน้า SGS จะโหลดใหม่หนึ่งครั้ง" }] };
    case "plan": {
      const words = { help: state.plan.status === "ready" ? undefined : (true as const), ...sayPlan(state.plan, layout, replaces) };
      return state.notice ? { ...words, lines: [{ tone: "warn", text: NOTICES[state.notice] }, ...words.lines] } : words;
    }
    case "saving":
      return {
        title: `กำลังบันทึก ${state.plan.tasks.length} ช่อง`,
        place: state.plan.place,
        lines: [
          state.slow ? SLOW : { text: "หน้า SGS จะโหลดใหม่หนึ่งครั้ง แล้วเราจะตรวจทุกช่องให้" },
          ...(layout === "popup" ? [{ tone: "warn", text: "อย่าเพิ่งคลิกที่อื่น หน้าต่างนี้จะปิดก่อนตรวจเสร็จ" } as const] : []),
        ],
      };
    case "filled": {
      const words = { ...sayUnsaved(state.plan.tasks.length, layout), place: state.plan.place };
      return state.notice ? { ...words, lines: [{ text: NOTICES[state.notice] }, ...words.lines] } : words;
    }
    case "checked": {
      const { wrong, plan } = state;
      const count = plan.tasks.length;
      if (!wrong.length) {
        const { extra, noId, same, rows } = plan;
        const without = rows.filter((row) => !has(row)).map(({ no }) => no);
        const missing = rows.some(({ file }) => file === null);
        const gaps = gapsOf(plan);
        return {
          tone: "good",
          place: plan.place,
          title: same ? `บันทึกครบแล้วทั้ง ${count + same} ช่อง` : `บันทึกครบ ${count} ช่อง`,
          lines: [
            { text: "อ่านกลับจาก SGS แล้ว ตรงกับไฟล์ทุกช่องที่กรอก" },
            ...(extra.length ? [{ tone: "warn", text: `ยังไม่ได้ใส่คะแนนของ${some(extra.map(whoIs))} เพราะไม่อยู่ในกลุ่มนี้` } as const] : []),
            ...(noId.length ? [{ tone: "warn", text: `ยังไม่ได้ใส่คะแนนของ${some(noId.map(whoIs), "แถว")} เพราะไม่มีเลขประจำตัว` } as const] : []),
            ...(without.length ? [{ tone: missing ? "warn" : undefined, text: `ยังไม่มีคะแนนจากไฟล์: เลขที่ ${some(without)}` } as const] : []),
            ...(plan.onlyEmpty ? [{ text: sayKept(plan) }] : []),
            ...(gaps.count ? [{ text: `เว้นว่างไว้ ${gaps.count} ช่อง ที่เลขที่ ${some(gaps.who)}` }] : []),
            ...more(plan.more),
            { text: `ชุดต่อไป: เปิดกลุ่มหรือช่องใหม่ใน SGS คัดลอกคะแนน แล้ว${press(layout, "อ่านคะแนนชุดต่อไป", true)}` },
          ],
          action: { label: "อ่านคะแนนชุดต่อไป", does: "next" },
        };
      }
      const who = plan.rows.filter(({ cells }) => cells.some(({ id }) => wrong.includes(id))).map(({ no }) => no);
      const rest = count - wrong.length;
      const unit = plan.kind ? "ข้อ" : "ช่อง";
      const byHand = plan.rows.flatMap(({ no, cells }) => cells.filter(({ id }) => wrong.includes(id)).map(({ column, value }) => `เลขที่ ${no} ${unit} ${column} = ${value}`));
      return {
        tone: "err",
        place: plan.place,
        title: `SGS ไม่ได้บันทึก ${wrong.length} จาก ${count} ช่อง`,
        lines: [
          { tone: "err", text: `เลขที่ ${some(who)} คะแนนใน SGS ยังไม่ตรงกับไฟล์`, box: wrong[0] },
          ...(rest ? [{ text: `อีก ${rest} ช่องบันทึกแล้ว` }] : []),
          ...(plan.retry ? [{ text: `ลองอีกครั้งแล้วยังไม่ได้ พิมพ์ใน SGS เอง: ${some(byHand, "ช่อง")}` }] : []),
        ],
        help: true,
        action: { label: plan.kind ? `กรอก ${wrong.length} ช่องที่เหลือ` : `บันทึก ${wrong.length} ช่องที่เหลือ`, does: "fill" },
      };
    }
    case "unsure":
      return {
        tone: "warn",
        place: state.tried.place,
        title: state.why === "changed" ? "ยังตรวจไม่ได้ว่าบันทึกครบ" : "ยังไม่รู้ว่าบันทึกแล้วหรือไม่",
        lines: [
          {
            text:
              state.why === "changed"
                ? `กลับไปที่ ${state.tried.place || "วิชาและกลุ่มเดิม"} แล้วตรวจอีกครั้ง ${state.tried.kind ? "ถ้ายังไม่ได้กดบันทึกใน SGS คะแนนอาจหาย ต้องกรอกใหม่" : "ถ้า SGS ให้เข้าสู่ระบบใหม่ ให้เข้าก่อน"}`
                : layout === "table"
                  ? "โหลดหน้า SGS ใหม่ แล้วเราจะตรวจให้เอง กรอกซ้ำได้ ไม่เสียหาย"
                  : `โหลดหน้า SGS ใหม่ แล้ว${press(layout, "ตรวจอีกครั้ง")} กรอกซ้ำได้ ไม่เสียหาย`,
          },
        ],
        help: true,
        action: { label: "ตรวจอีกครั้ง", does: "again" },
      };
  }
}
