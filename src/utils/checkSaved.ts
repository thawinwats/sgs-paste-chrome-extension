import type { Expected } from "./pasteIntoSgs";

export type Wrong = { row: number; column: string };
export type CheckResult = { status: "waiting" } | { status: "changed" } | { status: "checked"; wrong: Wrong[] };

/**
 * Reads the boxes again once SGS has loaded the page with what it saved. Like pasteIntoSgs, it runs
 * inside the SGS page and can use nothing from outside itself.
 */
export function checkSaved(expected: Expected[]): CheckResult {
  if (document.readyState !== "complete" || document.querySelector("[data-sgs-quicksync]")) return { status: "waiting" };

  const squeeze = (text: string | null) => (text ?? "").replace(/\s+/g, "");
  const isRowOf = (box: Element, who: string) => {
    for (let row = box.closest("tr"); row; row = row.parentElement?.closest("tr") ?? null) {
      const text = squeeze(row.textContent);
      // The first row outwards with any text of its own is the student's.
      if (/\d/.test(text)) return text.includes(squeeze(who));
    }
    return false;
  };

  const wrong: Wrong[] = [];
  for (const { id, who, value, row, column } of expected) {
    const box = document.getElementById(id) as HTMLInputElement | null;
    // Another class or page size: this box belongs to another student now.
    if (!box || !isRowOf(box, who)) return { status: "changed" };
    const now = box.value.trim();
    // SGS shows 9 as 9.0.
    if (now !== value && !(now !== "" && Number(now) === Number(value))) wrong.push({ row, column });
  }
  return { status: "checked", wrong };
}
