import type { PasteResult } from "./pasteIntoSgs";

export type Message = { kind: "ok" | "error"; text: string };

/** What the popup tells the teacher. An error always means that nothing was filled. */
export function messageFor(result: PasteResult): Message {
  const error = (text: string): Message => ({ kind: "error", text });
  switch (result.status) {
    case "started":
      return { kind: "ok", text: `กำลังกรอก ${result.boxes} ช่อง ใช้เวลาราว ${result.seconds} วินาที ดูความคืบหน้าที่มุมขวาล่างของหน้า SGS` };
    case "done":
      return result.boxes
        ? { kind: "ok", text: `กรอกแล้ว ${result.boxes} ช่อง ดูขั้นตอนต่อไปที่มุมขวาล่างของหน้า SGS` }
        : { kind: "ok", text: `ไม่มีช่องที่ต้องกรอก คะแนนตรงกับใน SGS อยู่แล้ว ${result.same} ช่อง` };
    case "busy":
      return error("กำลังกรอกอยู่ รอให้เสร็จ หรือกดหยุดที่มุมขวาล่างของหน้า SGS");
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
