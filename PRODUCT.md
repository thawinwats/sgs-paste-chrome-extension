# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Thai school teachers who enter a whole class of scores into SGS, the national grade system, on a school or home computer. They are often close to the deadline, and many are not confident with computers. (Confirmed 2026-12-31.)

## Product Purpose

SGS QuickSync is a Chrome extension that takes scores copied from Excel or Google Sheets and puts them into the SGS page that is open. It succeeds when the teacher knows that every score went to the right student and was saved.

## Positioning

It fills the class at once, saves with SGS's own button, then reads the page again to prove that each score is there. It is free and open source, and it is part of Math Now.

## Operating Context

- The extension opens as a popup over the SGS page. It closes when the teacher clicks anywhere else.
- Score files come both ways: some have the student ID (เลขประจำตัว) beside the scores, and some have only scores. Both must work.
- SGS shows 10 students at a time until the teacher changes the page size.
- SGS says on the score page that pressing Save is not needed, so teachers may skip it.

## Capabilities and Constraints

- Three SGS pages: บันทึกผลการเรียน, บันทึก คุณลักษณะอันพึงประสงค์, and บันทึก การอ่าน คิดวิเคราะห์ และเขียน.
- In 1.1.0: checks before filling (rows, columns, full score, numbers), fills all boxes, and on the score page saves and checks.
- Planned for 1.2.0, not built: matching by student ID, a preview before filling, matching by row order when there are no IDs.
- Saving loads the SGS page again. On the other two pages the teacher presses Save.
- Scores stay on the teacher's computer and in SGS. The extension sends them nowhere else.
- Permissions: `activeTab`, `clipboardRead`, `scripting`.
- Terms teachers know: วิชา, กลุ่ม, เลขที่, เลขประจำตัว, ช่อง, คะแนนเต็ม.

## Brand Commitments

- The name stays SGS QuickSync. It looks like part of Math Now, and teachers can find Math Now's other tools from it. (Confirmed 2026-12-31.)
- All text for teachers is in Thai.
- It is not an official SGS product and must not look like one.

## Evidence on Hand

- One class of 25 on the real SGS, 2026-12-31: 48 scores saved in 3.5 seconds, all correct after a refresh.
- No teacher quotes, user counts or ratings. Do not invent them.
- Screenshots and videos use made-up students only.

## Product Principles

1. Never say "saved" before the scores have been read back from SGS.
2. Show who gets which score before anything is written.
3. When something is wrong, name the student and the fix, and write nothing.
4. One clear next step at a time.

## Accessibility & Inclusion

Text must be comfortable for teachers of any age, readable without relying on color alone, and usable by keyboard.
