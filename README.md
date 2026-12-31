# วางคะแนนลง SGS

A free Chrome extension for Thai teachers. It pastes copied scores into the ticked columns of an SGS (ระบบงานทะเบียนวัดผล) score page, a whole class at once.

It works well with the free score converter: https://math-now-th.vercel.app/score-converter

## Use

1. Copy the scores from Excel, Google Sheets or the score converter. One column of scores for each SGS column.
2. Open the score page in SGS and tick the header of each column to fill.
3. Press the extension's icon, then **วางคะแนน**.
4. Check the scores in SGS.

Scores go in by row, so the order of the students must be the same as in SGS. Blank lines clear that student's box. If any score is above the column's full score, nothing is pasted.

## Privacy

The extension reads the clipboard only when the button is pressed, and writes only into the page that is open. It sends and keeps nothing.

## Develop

```bash
bun install
bun run build      # into build/
```

In `chrome://extensions`, turn on Developer mode, press **Load unpacked** and choose `build/`. `test-table.html` is a copy of an SGS table with made-up students. Keep it made-up.

## Release

Raise `version` in `public/manifest.json`, build, zip what is inside `build/`, and upload it in the Chrome Web Store dashboard.
