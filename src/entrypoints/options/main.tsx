import { useEffect, useState } from "preact/hooks";
import { DEFAULT_LAYOUT, DEFAULT_WAY, getLayout, getWay, type Layout, onWay, setLayout, setWay, type Way } from "../../core/settings";
import { LayoutPicture } from "../../ui/layout-picture";
import { Brand, GUIDE } from "../../ui/parts";
import { start } from "../../ui/start";

const LAYOUTS: { id: Layout; name: string; about: string }[] = [
  { id: "panel", name: "แผงข้าง", about: "เห็นรายชื่อคู่กับหน้า SGS และเปิดค้างไว้ระหว่างบันทึก" },
  { id: "table", name: "บนตาราง SGS", about: "เห็นคะแนนใหม่ในช่องของ SGS ก่อนบันทึก หน้าจอกว้างเต็มที่" },
  { id: "popup", name: "หน้าต่างเล็ก", about: "เปิดจากไอคอนเหมือนเดิม แต่จะปิดเมื่อคลิกที่หน้า SGS ต้องกดไอคอนอีกครั้งเพื่อตรวจ" },
];
const WAYS: { id: Way; name: string; about: string }[] = [
  { id: "check", name: "ตรวจก่อน", about: "เห็นคะแนนของทุกคนก่อน แล้วค่อยกดกรอกและบันทึก" },
  { id: "now", name: "โหมด Light", about: "ลงคะแนนเลยเหมือนรุ่นแรก กดไอคอนครั้งเดียว กรอกและบันทึกทันที จะหยุดถามเมื่อมีอะไรไม่ตรง เช่น คะแนนเกินเต็ม หรือมีคะแนนเดิม" },
];
const query = new URLSearchParams(location.search);
const from = Number(query.get("from"));
/** The icon was pressed on a page that Chrome keeps for itself. */
const blocked = query.has("blocked");

/** Closes the settings and brings the tab the teacher came from back in front. */
async function goBack() {
  await chrome.tabs.update(from, { active: true }).catch(() => {});
  window.close();
}

function Options() {
  const [layout, choose] = useState<Layout | null>(null);
  const [way, chooseWay] = useState<Way | null>(null);
  const [saved, setSaved] = useState(false);
  const [shortcut, setShortcut] = useState("");
  useEffect(() => void getLayout().then(choose), []);
  useEffect(() => {
    void getWay().then(chooseWay);
    return onWay(chooseWay);
  }, []);
  useEffect(() => void chrome.commands.getAll().then((all) => setShortcut(all.find(({ name }) => name === "_execute_action")?.shortcut ?? "")), []);
  if (!layout || !way) return null;

  const pick = async (next: Layout) => {
    choose(next);
    await setLayout(next);
    setSaved(true);
  };
  const pickWay = async (next: Way) => {
    chooseWay(next);
    await setWay(next);
    setSaved(true);
  };
  return (
    <main class="set">
      <header class="hd">
        <Brand />
      </header>
      {blocked && (
        <p class="why" role="status" data-testid="blocked">
          เปิดหน้าบันทึกคะแนนใน SGS ก่อน แล้วกดไอคอนอีกครั้ง
        </p>
      )}
      <h1>ตั้งค่า</h1>
      <fieldset>
        <legend>เลือกที่แสดงคะแนนและผลตรวจ</legend>
        <div class="lays">
          {LAYOUTS.map(({ id, name, about }) => (
            <label key={id} class="lay" data-testid={`layout-${id}`}>
              <input type="radio" name="layout" checked={layout === id} onChange={() => pick(id)} />
              <LayoutPicture layout={id} />
              <b>
                <i />
                {name}
                {id === DEFAULT_LAYOUT && <small>ค่าเริ่มต้น</small>}
              </b>
              <span>{about}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>เลือกว่าจะตรวจก่อน หรือใช้โหมด Light สลับได้จากสวิตช์ “ตรวจข้อมูลก่อนวาง” ในส่วนเสริมด้วย</legend>
        <div class="lays">
          {WAYS.map(({ id, name, about }) => (
            <label key={id} class="lay" data-testid={`way-${id}`}>
              <input type="radio" name="way" checked={way === id} onChange={() => pickWay(id)} />
              <b>
                <i />
                {name}
                {id === DEFAULT_WAY && <small>ค่าเริ่มต้น</small>}
              </b>
              <span>{about}</span>
            </label>
          ))}
        </div>
        <p class="caution" data-testid="no-id-note">
          ถ้าคัดลอกมาแค่คะแนน ไม่มีเลขประจำตัว จะใส่ตามลำดับแถวและขึ้นคำเตือน ไม่หยุดถาม ไฟล์ต้องเรียงนักเรียนเหมือนใน SGS
        </p>
      </fieldset>
      <div class="rowx">
        <p role="status" data-testid="saved" class={saved ? "good" : ""}>
          {saved
            ? `บันทึกแล้ว กลับไปหน้า SGS แล้วกดไอคอน SGS QuickSync ได้เลย`
            : "เปลี่ยนได้ทุกเมื่อ ทุกแบบบันทึกแล้วตรวจกับ SGS ให้ทุกช่อง"}
        </p>
        {from > 0 && (
          <button type="button" class="main" data-testid="back" onClick={goBack}>
            กลับไปแท็บเดิม
          </button>
        )}
      </div>
      <ul class="about">
        <li>
          <a href={GUIDE} target="_blank" rel="noreferrer">
            วิธีใช้<span>เปิดคู่มือบนเว็บ Math Now</span>
          </a>
        </li>
        <li>
          <a href="https://math-now-th.vercel.app/" target="_blank" rel="noreferrer">
            เครื่องมืออื่นของ Math Now<span>แปลงคะแนนเต็ม และแปลงรูปเป็น PDF</span>
          </a>
        </li>
        {shortcut && (
          <li>
            ปุ่มลัดแทนการกดไอคอน<span>{shortcut}</span>
          </li>
        )}
        <li>
          <a href="https://github.com/thawinwats/sgs-paste-chrome-extension/issues" target="_blank" rel="noreferrer">
            แจ้งปัญหา<span>เปิด GitHub ทุกคนมองเห็น อย่าใส่ข้อมูลนักเรียน</span>
          </a>
        </li>
        <li>
          รุ่น<span>{chrome.runtime.getManifest().version}</span>
        </li>
      </ul>
      <p class="note">SGS QuickSync ไม่ใช่โปรแกรมของ สพฐ. หรือผู้ดูแลระบบ SGS</p>
    </main>
  );
}
start(<Options />);
