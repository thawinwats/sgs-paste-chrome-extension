# SGS QuickSync

ส่วนเสริมฟรีของ Chrome สำหรับครู คัดลอกคะแนนจาก Excel หรือ Google Sheets แล้ววางลงตารางในระบบ SGS ได้ทั้งห้องในครั้งเดียว ไม่ต้องพิมพ์ทีละช่อง

**[ติดตั้งจาก Chrome Web Store](https://chromewebstore.google.com/detail/sgs-quicksync/gmdcciohmiopahooieigkdplpcinlemb)** · [ดูวิดีโอวิธีใช้](https://www.youtube.com/watch?v=9Y5OZzREApY) · [English](#english)

> SGS QuickSync ไม่ใช่โปรแกรมของ สพฐ. หรือผู้ดูแลระบบ SGS กรุณาตรวจคะแนนในระบบและ ปพ.5 ทุกครั้งก่อนส่ง

## ใช้กับหน้าไหนได้บ้าง

| หน้าใน SGS | ก่อนกรอก | บันทึก |
| --- | --- | --- |
| บันทึกผลการเรียน | ติ๊กหัวช่องให้เท่ากับจำนวนช่องคะแนนที่คัดลอกมา | ส่วนเสริมกดบันทึกของ SGS ให้ แล้วตรวจทุกช่อง |
| บันทึก คุณลักษณะอันพึงประสงค์ | ไม่ต้องติ๊กหัวช่อง เริ่มจากข้อ 1 | ส่วนเสริมกดบันทึกของ SGS ให้ แล้วตรวจทุกช่อง |
| บันทึก การอ่าน คิดวิเคราะห์ และเขียน | ไม่ต้องติ๊กหัวช่อง เริ่มจากข้อ 1 | ส่วนเสริมกดบันทึกของ SGS ให้ แล้วตรวจทุกช่อง |

## วิธีติดตั้ง

ใช้ Chrome บนคอมพิวเตอร์ ใช้บนมือถือหรือแท็บเล็ตไม่ได้

1. เปิด [หน้า SGS QuickSync ใน Chrome Web Store](https://chromewebstore.google.com/detail/sgs-quicksync/gmdcciohmiopahooieigkdplpcinlemb)
2. กดปุ่มเพิ่มลงใน Chrome แล้วกดยืนยัน

## วิธีใช้

1. เข้า SGS เปิดหน้าที่จะกรอก แล้วเลือกวิชาและกลุ่ม
2. ถ้าเป็นหน้าบันทึกผลการเรียน ให้ติ๊กหัวช่องที่จะใส่คะแนน
3. ใน Excel หรือ Google Sheets ลากเลือกตั้งแต่เลขประจำตัวถึงคะแนนช่องสุดท้าย แล้วคัดลอก มีชื่ออยู่ตรงกลางได้
4. กดไอคอน SGS QuickSync หรือกด `Alt+Shift+S` แล้วตรวจว่าวิชา กลุ่ม และคะแนนของแต่ละคนถูกต้อง
5. กด **กรอกและบันทึก** แล้วรอจนขึ้นว่า **บันทึกครบ** หน้า SGS จะโหลดใหม่หนึ่งครั้ง
6. ถ้ามีชุดต่อไป ให้เปิดกลุ่มหรือช่องใหม่ใน SGS คัดลอกคะแนน แล้วกด **อ่านคะแนนชุดต่อไป**

ถ้าไม่ต้องการดูคะแนนก่อนทุกครั้ง ปิดสวิตช์ **ตรวจข้อมูลก่อนวาง** ในหน้าตั้งค่า แผงข้าง หรือหน้าต่างเล็ก แล้วกดไอคอนครั้งเดียว ส่วนเสริมจะกรอก บันทึก และตรวจให้ทันที แต่จะหยุดถามก่อนเมื่อมีอะไรไม่ตรง เช่น คะแนนเกินคะแนนเต็ม มีนักเรียนที่ไม่อยู่ในกลุ่ม หรือช่องมีคะแนนเดิมอยู่

ถ้าคัดลอกแถวหัวตารางมาด้วย ส่วนเสริมจะแสดงชื่อช่องในไฟล์ไว้ใต้ชื่อช่องของ SGS ให้เทียบกัน

ลำดับนักเรียนในไฟล์ไม่ต้องตรงกับ SGS เพราะจับคู่ด้วยเลขประจำตัว ถ้าไฟล์ไม่มีเลขประจำตัวก็ใช้ได้ คะแนนจะลงตามลำดับแถวและขึ้นคำเตือน ไฟล์จึงต้องเรียงนักเรียนเหมือนใน SGS และมีจำนวนแถวเท่ากัน คนที่ไม่มีคะแนนให้เว้นแถวว่างไว้

## เลือกแบบที่ชอบได้

กดปุ่มตั้งค่าในส่วนเสริม แล้วเลือกว่าจะตรวจคะแนนที่ไหน

- **แผงข้าง** (ค่าเริ่มต้น): เห็นรายชื่อคู่กับหน้า SGS แก้คะแนนในรายชื่อได้ และเปิดค้างไว้ได้
- **บนตาราง SGS**: ปุ่มเล็กมุมจอ มีแค่ที่จำเป็น เหมาะกับคนที่ใช้คล่องแล้ว เห็นคะแนนใหม่ในช่องของ SGS ก่อนบันทึก
- **หน้าต่างเล็ก**: ลากแถบบนไปวางตรงไหนก็ได้ในหน้า SGS เปิดค้างไว้ระหว่างบันทึก และครั้งต่อไปจะเปิดที่เดิม

## แก้คะแนนในส่วนเสริมได้เลย

แผงข้างและหน้าต่างเล็กแสดงเฉพาะนักเรียนที่ควรดู เช่น คะแนนเกินคะแนนเต็ม มีคะแนนเดิม หรือไม่มีคะแนน เปิดสวิตช์ **แสดงทุกคน** เพื่อดูทั้งห้อง

พิมพ์คะแนนใหม่ในรายชื่อได้ก่อนบันทึก กด `Enter` หรือลูกศรเพื่อขึ้นลง คะแนนที่แก้จะลงใน SGS แต่ไฟล์เดิมไม่เปลี่ยน อย่าลืมแก้ในไฟล์ด้วย

## สีของช่องในตาราง SGS ก่อนบันทึก

| สี | ความหมาย |
| --- | --- |
| เขียว | จะกรอกคะแนนลงช่องนี้ |
| เทา | คะแนนใน SGS ตรงกับไฟล์อยู่แล้ว |
| ส้ม | มีคะแนนเดิม และไม่ตรงกับไฟล์ |
| แดง | ต้องแก้ก่อน คะแนนเกินคะแนนเต็มหรือไม่ถูกต้อง |

แผงข้างและหน้าต่างเล็กบอกจำนวนช่องของแต่ละสีไว้ด้วย สีจะหายไปเมื่อบันทึกหรือปิดส่วนเสริม ถ้าปิดสวิตช์ **ตรวจข้อมูลก่อนวาง** จะเห็นสีเฉพาะตอนที่ส่วนเสริมหยุดถาม

## ส่วนเสริมตรวจอะไรให้ก่อนกรอก

ถ้าพบข้อใดข้อหนึ่ง จะยังไม่กรอกอะไรเลย และบอกว่าต้องแก้ตรงไหน

- คะแนนเกินคะแนนเต็ม หรือไม่ใช่ตัวเลข
- จำนวนช่องไม่ตรงกับที่ติ๊กไว้
- ไฟล์เป็นของกลุ่มอื่น หรือมีเลขประจำตัวซ้ำ
- ชื่อในไฟล์เป็นของนักเรียนคนอื่น เช่น เรียงไฟล์แล้วเลขประจำตัวไม่ตามไปด้วย
- SGS แสดงนักเรียนไม่ครบ กดปุ่มเดียวให้แสดงทั้งห้องได้

ถ้าชื่อหรือหัวช่องในไฟล์ดูไม่ตรงกับ SGS จะบอก และให้ติ๊กยืนยันก่อนกรอก

ถ้ามีคนในไฟล์ที่ไม่อยู่ในกลุ่ม จะบอกชื่อและเลขประจำตัว และให้เลือกว่าจะกรอกเฉพาะคนที่ตรงกันหรือไม่

## ข้อควรระวัง

- ถ้าช่องที่จะกรอกมีคะแนนเดิมอยู่ ส่วนเสริมจะบอกว่ากี่ช่อง ของใคร และให้เลือกก่อนว่าจะ **เก็บของเดิม** หรือ **แทนด้วยของใหม่** ถ้าเลือกแทน หลังบันทึกจะมีปุ่ม **คัดลอกคะแนนเดิม** ให้เก็บไว้ในไฟล์ได้
- ช่องที่เว้นว่างไว้ในไฟล์ จะไม่เปลี่ยนคะแนนเดิม

## คำถามที่พบบ่อย

**ขึ้นว่า “เปิดหน้าบันทึกคะแนนใน SGS ก่อน”**
เปิดหน้าใดหน้าหนึ่งใน 3 หน้าด้านบนให้โหลดเสร็จก่อน แล้วกดไอคอนส่วนเสริมอีกครั้ง

**ขึ้นว่า “ยังอ่านหน้านี้ไม่ได้”**
Chrome ให้ส่วนเสริมอ่านเฉพาะแท็บที่กดไอคอน ไปที่แท็บ SGS แล้วกดไอคอนอีกครั้ง

**ขึ้นว่า “อ่านคะแนนที่คัดลอกไม่ได้”**
คลิกในส่วนเสริมหนึ่งครั้ง แล้วกดปุ่มอีกครั้ง ถ้ายังไม่ได้ ให้คัดลอกจากไฟล์ใหม่

**เปลี่ยนปุ่มลัด `Alt+Shift+S` ได้ไหม**
ได้ พิมพ์ `chrome://extensions/shortcuts` ในช่องที่อยู่ของ Chrome แล้วตั้งปุ่มใหม่

**ปิดส่วนเสริมระหว่างบันทึกได้ไหม**
รอจนขึ้นว่าบันทึกครบก่อน ถ้าเผลอปิด ให้โหลดหน้า SGS ใหม่ แล้วเปิดส่วนเสริมเพื่อตรวจอีกครั้ง

## ความเป็นส่วนตัว

ส่วนเสริมไม่ส่งคะแนนไปที่อื่นนอกจากหน้า SGS ที่เปิดอยู่ แบบบนตาราง SGS และหน้าต่างเล็กจะพักคะแนนไว้ในหน่วยความจำของ Chrome ระหว่างที่หน้า SGS โหลดใหม่ และลบเมื่อตรวจเสร็จ สิ่งที่จำไว้ถาวรมีแค่แบบที่เลือกในหน้าตั้งค่า ตำแหน่งของหน้าต่างเล็ก และสวิตช์ทั้งสอง อ่านเพิ่มได้ที่[หน้าความเป็นส่วนตัวของ Math Now](https://math-now-th.vercel.app/privacy)

| สิทธิ์ที่ขอ | ใช้ทำอะไร |
| --- | --- |
| `activeTab` | ใช้กับแท็บที่เปิดอยู่ เมื่อครูกดไอคอนส่วนเสริม |
| `clipboardRead` | อ่านคะแนนที่คัดลอกไว้ เมื่อครูกดไอคอนหรือปุ่มอ่านคะแนน |
| `scripting` | อ่านรายชื่อและใส่คะแนนในช่องของหน้า SGS |
| `sidePanel` | แสดงแผงข้าง |
| `storage` | จำแบบที่เลือกในหน้าตั้งค่า และพักคะแนนระหว่างที่หน้า SGS โหลดใหม่ |

## แจ้งปัญหา

แจ้งได้ที่ [GitHub Issues](https://github.com/thawinwats/sgs-paste-chrome-extension/issues) หน้านี้ทุกคนมองเห็น กรุณาอย่าใส่ชื่อ เลขประจำตัว คะแนน หรือภาพหน้าจอที่มีข้อมูลนักเรียน

---

## English

SGS QuickSync is a free Chrome extension for Thai teachers. It pastes scores copied from Excel or Google Sheets into SGS (Secondary Grading System), the online grading system used by Thai secondary schools. It is not an official SGS product.

It fills three SGS pages: course scores, desirable characteristics, and reading, analytical thinking and writing. It matches students by ID, or by row order when the copied cells have no IDs, and shows every score before it fills anything, unless the teacher turned off the "check first" switch, which fills at once. It then presses SGS's save button and reads the page again to check each score. `Alt+Shift+S` opens it. Teachers choose between a side panel, a bar on the SGS page and a small window they can move around that page. Scores go only into the open SGS page.

### Development

You need [Bun](https://bun.sh).

```bash
git clone https://github.com/thawinwats/sgs-paste-chrome-extension.git
cd sgs-paste-chrome-extension
bun install
bun test
bun run check
bun run build
```

`bun tests/sgs-server.ts` starts a made-up SGS at http://localhost:4173 (also `/ten`, `/q`, `/?drop` and `/?slow=15`), so you never need real students.

To try your build, open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and select `build/chrome-mv3`. After a change, build again and press the reload icon on the extension's card.

The extension uses [WXT](https://wxt.dev), Preact and TypeScript.

| Path | What it does |
| --- | --- |
| `src/core/plan.ts` | Matches the copied cells to the students and checks them. It writes nothing |
| `src/core/use-sync.ts` | The steps every layout shares: read, fill, save, check |
| `src/core/say.ts` | Everything the teacher reads |
| `src/page/in-page.ts` | Reads, fills and checks the SGS page. These functions run inside it, so they cannot use imports |
| `src/ui/` | The three layouts and their styles |
| `src/entrypoints/` | The side panel, the two layouts in the SGS page (`overlay`: the bar and the small window), the settings and the background script |
| `tests/` | Tests on small made-up copies of the SGS pages |
| `wxt.config.ts` | Name and permissions. The version is in `package.json` |

Never put real student names, IDs or scores in code, tests, screenshots or issues.
