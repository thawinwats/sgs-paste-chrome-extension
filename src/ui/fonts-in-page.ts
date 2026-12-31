import inter400 from "./fonts/inter-400.woff2?inline";
import inter700 from "./fonts/inter-700.woff2?inline";
import inter800 from "./fonts/inter-800.woff2?inline";
import prompt400 from "./fonts/prompt-thai-400.woff2?inline";
import prompt700 from "./fonts/prompt-thai-700.woff2?inline";
import prompt800 from "./fonts/prompt-thai-800.woff2?inline";

const THAI = "U+0E01-0E5B, U+200C-200D, U+25CC";
const LATIN = "U+0020-007E, U+00B7, U+2018-201D";

/** Fonts for the bar on the SGS page, under names that cannot change how SGS itself looks. */
export function addFonts() {
  const fonts: [string, string, string][] = [
    [prompt400, "400", THAI],
    [prompt700, "700", THAI],
    [prompt800, "800", THAI],
    [inter400, "400", LATIN],
    [inter700, "700", LATIN],
    [inter800, "800", LATIN],
  ];
  for (const [data, weight, unicodeRange] of fonts) {
    const bytes = Uint8Array.from(atob(data.slice(data.indexOf(",") + 1)), (char) => char.charCodeAt(0));
    document.fonts.add(new FontFace("SGS QuickSync", bytes, { weight, unicodeRange }));
  }
}
