import type { CheckResult } from "./checkSaved";
import type { PasteResult } from "./pasteIntoSgs";

export type Message = { kind: "ok" | "wait" | "error"; text: string };

const moreStudents = (more: number) => (more > 0 ? ` ยังมีนักเรียนอีก ${more} คนที่ไม่ได้แสดงในหน้านี้` : "");

/** What the popup tells the teacher. An error always means that nothing was filled. */
export function messageFor(result: PasteResult): Message {
  const error = (text: string): Message => ({ kind: "error", text });
  switch (result.status) {
    case "saving":
      return { kind: "wait", text: `กำลังบันทึก ${result.expected.length} ช่อง อย่าเพิ่งปิดหน้าต่างนี้` };
    case "done":
      return result.boxes
        ? { kind: "ok", text: `กรอกแล้ว ${result.boxes} ช่อง กดปุ่มบันทึกของ SGS ก่อนออกจากหน้านี้${moreStudents(result.more)}` }
        : { kind: "ok", text: `ไม่มีช่องที่ต้องกรอก คะแนนตรงกับใน SGS อยู่แล้ว ${result.same} ช่อง` };
    case "no-save-button":
      return error("ไม่พบปุ่มบันทึกของ SGS โหลดหน้าใหม่แล้วลองอีกครั้ง");
    case "no-students":
      return error("ไม่พบรายชื่อนักเรียน เลือกวิชาและกลุ่มใน SGS ก่อน");
    case "empty":
      return error("ยังไม่ได้คัดลอกคะแนน คัดลอกจาก Excel หรือ Google Sheets ก่อน");
    case "no-column":
      return error("ยังไม่ได้เลือกช่อง ติ๊กหัวช่องใน SGS ที่จะใส่คะแนนก่อน");
    case "columns":
      return error(`คัดลอกมา ${result.copied} ช่อง แต่ใน SGS ใส่ได้ ${result.expected} ช่อง คัดลอกเฉพาะคะแนนให้จำนวนช่องตรงกัน`);
    case "rows":
      return error(
        result.total > result.shown && result.copied > result.shown
          ? `คัดลอกมา ${result.copied} แถว แต่ SGS แสดงแค่ ${result.shown} จาก ${result.total} คน ตั้งจำนวนต่อหน้าใน SGS เป็น ${result.total} แล้วกด “หน้า”`
          : `คัดลอกมา ${result.copied} แถว แต่ SGS แสดงนักเรียน ${result.shown} คน คัดลอกให้ครบทุกคน คนที่ไม่มีคะแนนให้เว้นว่างไว้`,
      );
    case "locked":
      return error(`ช่อง ${result.column} ยังพิมพ์ใน SGS ไม่ได้ ติ๊กหัวช่องอีกครั้ง หรือถามฝ่ายวิชาการว่าเปิดให้กรอกหรือยัง`);
    case "not-a-score":
      return error(`แถวที่ ${result.row} ช่อง ${result.column} เป็น “${result.value}” ซึ่งใส่เป็นคะแนนไม่ได้ แก้แล้วคัดลอกใหม่`);
    case "over":
      return error(`แถวที่ ${result.row} ช่อง ${result.column} ได้ ${result.value} เกินคะแนนเต็ม ${result.max} แก้แล้วคัดลอกใหม่`);
  }
}

/** What the popup tells the teacher once SGS has saved. `null` means SGS did not finish in time. */
export function messageForCheck(check: CheckResult | null, boxes: number, more: number): Message {
  if (check?.status !== "checked") {
    return {
      kind: "error",
      text: check?.status === "changed" ? "หน้า SGS เปลี่ยนไประหว่างบันทึก เปิดวิชาและกลุ่มเดิม แล้วตรวจคะแนน" : "SGS ใช้เวลานานผิดปกติ โหลดหน้าใหม่ แล้วตรวจคะแนน",
    };
  }
  const { wrong } = check;
  if (!wrong.length) return { kind: "ok", text: `บันทึกครบ ${boxes} ช่อง ตรวจกับ SGS แล้ว${moreStudents(more)}` };
  const places = wrong.slice(0, 3).map(({ row, column }) => `แถวที่ ${row} ช่อง ${column}`);
  const rest = wrong.length > 3 ? ` และอีก ${wrong.length - 3} ช่อง` : "";
  return { kind: "error", text: `SGS ไม่ได้บันทึก ${wrong.length} จาก ${boxes} ช่อง: ${places.join(", ")}${rest} วางใหม่อีกครั้ง หรือตรวจว่าช่องเปิดให้กรอกหรือยัง` };
}
