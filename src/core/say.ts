import type { Plan, Row } from "./plan";
import type { State } from "./use-sync";

export type Line = { tone?: "warn" | "err"; text: string };
/** `action` is the main button: what it says, and what pressing it does. */
export type Say = { title: string; lines: Line[]; action?: { label: string; does: "read" | "fill" | "again" | "show-all" | "next"; quiet?: true } };

const READ = { label: "อ่านคะแนนที่คัดลอก", does: "read" } as const;
const some = (list: string[], unit = "คน") => (list.length > 4 ? `${list.slice(0, 4).join(", ")} และอีก ${list.length - 4} ${unit}` : list.join(", "));
const has = (row: Row) => row.cells.some(({ value }) => value);
const more = (count: number): Line[] => (count > 0 ? [{ tone: "warn", text: `ยังมีนักเรียนอีก ${count} คนที่ SGS ไม่ได้แสดงในหน้านี้` }] : []);

/** The marks are typed in, and only the teacher can save them. `closes` is the small window, which cannot wait for that. */
const sayUnsaved = (boxes: number, closes: boolean): Say => ({
  title: `กรอกแล้ว ${boxes} ช่อง ยังไม่ได้บันทึก`,
  lines: [
    { tone: "warn", text: "กดปุ่มบันทึกของ SGS ก่อนออกจากหน้านี้" },
    { text: closes ? "บันทึกแล้วกดไอคอน SGS QuickSync อีกครั้งเพื่อตรวจ" : "เมื่อครูกดบันทึกแล้ว เราจะตรวจทุกช่องให้เอง" },
  ],
  action: { label: "ตรวจอีกครั้ง", does: "again", quiet: true },
});

function sayPlan(plan: Plan): Say {
  switch (plan.status) {
    case "other":
      return {
        title: "เปิดหน้าบันทึกคะแนนใน SGS ก่อน",
        lines: [{ text: "ใช้ได้กับ 3 หน้า: ผลการเรียน คุณลักษณะอันพึงประสงค์ และการอ่าน คิดวิเคราะห์ และเขียน" }],
      };
    case "no-class":
      return { title: "เลือกวิชาและกลุ่มใน SGS ก่อน", lines: [{ text: "เมื่อรายชื่อนักเรียนขึ้นแล้ว กดอ่านคะแนนอีกครั้ง" }], action: READ };
    case "empty":
      return { title: "คัดลอกคะแนนจากไฟล์ก่อน", lines: [{ text: "เปิด Excel หรือ Google Sheets เลือกคะแนนทั้งห้อง แล้วคัดลอก" }], action: READ };
    case "no-save-button":
      return { title: "ไม่พบปุ่มบันทึกของ SGS", lines: [{ tone: "err", text: "โหลดหน้า SGS ใหม่ แล้วลองอีกครั้ง ยังไม่ได้กรอกอะไร" }], action: READ };
    case "few":
      return {
        title: `SGS แสดงแค่ ${plan.shown} จาก ${plan.total} คน`,
        lines: [{ text: `คัดลอกมา ${plan.copied} คน ต้องแสดงให้ครบก่อนจึงจะกรอกได้` }],
        action: { label: `แสดงครบ ${plan.total} คน`, does: "show-all" },
      };
    case "columns": {
      const { copied, ticked, kind } = plan;
      const off = Math.abs(copied - ticked.length);
      if (!copied) return { title: "ไม่พบช่องคะแนนในที่คัดลอกมา", lines: [{ text: "เลือกให้ถึงช่องคะแนน แล้วคัดลอกใหม่" }], action: READ };
      if (kind) return { title: `คัดลอกมา ${copied} ช่อง แต่หน้านี้มี ${ticked.length} ข้อ`, lines: [{ text: "คัดลอกเฉพาะคะแนนรายข้อ เริ่มจากข้อ 1" }], action: READ };
      const now = ticked.length ? `ติ๊กหัวช่องใน SGS ไว้ ${ticked.length} ช่อง คือ ${ticked.join(", ")}` : "ยังไม่ได้ติ๊กหัวช่องใน SGS";
      return {
        title: copied > ticked.length ? `เลือกช่องใน SGS อีก ${off} ช่อง` : `เลือกช่องใน SGS เกินมา ${off} ช่อง`,
        lines: [{ text: `คัดลอกมา ${copied} ช่อง แต่${now}` }],
        action: { label: "แก้แล้ว ตรวจอีกครั้ง", does: "again" },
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
        lines: [{ tone: "err", text: "ไม่มีเลขประจำตัวในไฟล์ตรงกับหน้า SGS เลย เปิดวิชาและกลุ่มให้ตรงกับไฟล์" }],
        action: { label: "แก้แล้ว ตรวจอีกครั้ง", does: "again" },
      };
    case "duplicate":
      return { title: "มีเลขประจำตัวซ้ำในไฟล์", lines: [{ tone: "err", text: `เลขประจำตัว ${plan.id} มีมากกว่าหนึ่งแถว แก้ในไฟล์ แล้วคัดลอกใหม่` }], action: READ };
    case "locked":
      return {
        title: `ช่อง ${plan.column} ยังพิมพ์ใน SGS ไม่ได้`,
        lines: [{ text: "ติ๊กหัวช่องอีกครั้ง หรือถามฝ่ายวิชาการว่าเปิดให้กรอกหรือยัง" }],
        action: { label: "แก้แล้ว ตรวจอีกครั้ง", does: "again" },
      };
    case "bad": {
      const lines = plan.problems.slice(0, 3).map(({ who, column, value, max }): Line => ({
        tone: "err",
        text: max === null ? `${who} ช่อง ${column} เป็น “${value}” ซึ่งใส่เป็นคะแนนไม่ได้` : `${who} ช่อง ${column} ได้ ${value} แต่คะแนนเต็ม ${max}`,
      }));
      return {
        title: `ยังไม่ได้กรอก มี ${plan.problems.length} ช่องต้องแก้`,
        lines: [...lines, { text: `${plan.problems.length > 3 ? `และอีก ${plan.problems.length - 3} ช่อง ` : ""}แก้ในไฟล์ แล้วคัดลอกใหม่` }],
        action: { label: "อ่านคะแนนที่คัดลอกใหม่", does: "read" },
      };
    }
    case "ready": {
      const { tasks, rows, same, extra, noId, matched } = plan;
      if (!tasks.length && plan.unsaved) return sayUnsaved(plan.unsaved, true);
      if (!tasks.length) {
        return {
          title: same ? "คะแนนตรงกับใน SGS อยู่แล้ว" : "ไม่มีคะแนนที่ต้องกรอก",
          lines: [{ text: same ? `ตรงกันทั้ง ${same} ช่อง ไม่ต้องกรอกเพิ่ม` : "ช่องคะแนนที่คัดลอกมาว่างทั้งหมด" }, ...more(plan.more)],
          action: { label: "อ่านคะแนนชุดต่อไป", does: "next" },
        };
      }
      const people = rows.filter(({ cells }) => cells.some(({ state }) => state === "new")).length;
      const blank = rows.filter((row) => !has(row)).map(({ no }) => no);
      const old = rows.filter(({ cells }) => cells.some(({ state, before }) => state === "new" && before)).map(({ no }) => no);
      const replaced = rows.flatMap(({ cells }) => cells).filter(({ state, before }) => state === "new" && before).length;
      const lines: Line[] = [];
      if (extra.length) lines.push({ tone: "warn", text: `เลขประจำตัว ${some(extra)} ไม่มีในหน้า SGS จะข้าม${extra.length > 1 ? "คนเหล่านี้" : "คนนี้"}` });
      if (!matched) lines.push({ tone: "warn", text: "ไฟล์นี้ไม่มีเลขประจำตัว จะใส่ตามลำดับแถว ตรวจคนแรกและคนสุดท้ายกับไฟล์ก่อน" });
      const kept = blank.length ? `เลขที่ ${some(blank)} ไม่มีคะแนน จะไม่เปลี่ยน` : "";
      const pair = matched && !extra.length ? "จับคู่ด้วยเลขประจำตัวแล้ว" : "";
      if (pair || kept) lines.push({ text: [pair, kept].filter(Boolean).join(" ") });
      if (noId) lines.push({ tone: "warn", text: `ข้าม ${noId} แถวในไฟล์ที่ไม่มีเลขประจำตัว` });
      if (replaced) lines.push({ tone: "warn", text: `แทนคะแนนเดิม ${replaced} ช่อง ที่เลขที่ ${some(old)}` });
      return {
        title: extra.length ? `มี ${extra.length} คนในไฟล์ที่ไม่อยู่ในกลุ่มนี้` : `พร้อมกรอก ${tasks.length} ช่อง ให้ ${people} คน`,
        lines: [...lines, ...more(plan.more)],
        action: { label: extra.length ? `กรอก ${people} คนที่ตรงกัน` : plan.kind ? "กรอกคะแนน" : "กรอกและบันทึก", does: "fill" },
      };
    }
  }
}

/** What the teacher reads in every layout, and what the main button does. */
export function say(state: State, closes = false): Say {
  switch (state.step) {
    case "reading":
      return { title: "กำลังอ่านหน้า SGS", lines: [] };
    case "blocked":
      return { title: "ยังอ่านหน้านี้ไม่ได้", lines: [{ text: "เปิดหน้าบันทึกคะแนนใน SGS ปิด SGS QuickSync แล้วกดไอคอนอีกครั้ง" }] };
    case "showing":
      return { title: "กำลังแสดงนักเรียนให้ครบ", lines: [{ text: "หน้า SGS จะโหลดใหม่หนึ่งครั้ง" }] };
    case "plan":
      return sayPlan(state.plan);
    case "saving":
      return { title: `กำลังบันทึก ${state.plan.tasks.length} ช่อง`, lines: [{ text: "หน้า SGS จะโหลดใหม่หนึ่งครั้ง แล้วเราจะตรวจทุกช่องให้" }] };
    case "filled":
      return sayUnsaved(state.plan.tasks.length, closes);
    case "checked": {
      const { wrong, plan } = state;
      const count = plan.tasks.length;
      if (!wrong.length) {
        return {
          title: `บันทึกครบ ${count} ช่อง`,
          lines: [{ text: "อ่านกลับจาก SGS แล้ว ตรงกับไฟล์ทุกช่อง" }, ...more(plan.more)],
          action: { label: "อ่านคะแนนชุดต่อไป", does: "next" },
        };
      }
      const who = plan.rows.filter(({ cells }) => cells.some(({ id }) => wrong.includes(id))).map(({ no }) => no);
      const rest = count - wrong.length;
      return {
        title: `SGS ไม่ได้บันทึก ${wrong.length} จาก ${count} ช่อง`,
        lines: [
          { tone: "err", text: `เลขที่ ${some(who)} คะแนนใน SGS ยังไม่ตรงกับไฟล์` },
          ...(rest ? [{ text: `อีก ${rest} ช่องบันทึกแล้ว` }] : []),
        ],
        action: { label: plan.kind ? `กรอก ${wrong.length} ช่องที่เหลือ` : `บันทึก ${wrong.length} ช่องที่เหลือ`, does: "fill" },
      };
    }
    case "unsure":
      return {
        title: state.why === "changed" ? "หน้า SGS เปลี่ยนไปแล้ว" : "SGS ใช้เวลานานผิดปกติ",
        lines: [
          {
            tone: "err",
            text: state.why === "changed" ? "เปิดวิชาและกลุ่มเดิม แล้วตรวจอีกครั้ง" : "โหลดหน้า SGS ใหม่ แล้วตรวจอีกครั้งว่าคะแนนอยู่ครบ",
          },
        ],
        action: { label: "ตรวจอีกครั้ง", does: "again" },
      };
  }
}
