import interLatin400 from "@fontsource/inter/files/inter-latin-400-normal.woff2?inline";
import interLatin700 from "@fontsource/inter/files/inter-latin-700-normal.woff2?inline";
import promptThai400 from "@fontsource/prompt/files/prompt-thai-400-normal.woff2?inline";
import promptThai700 from "@fontsource/prompt/files/prompt-thai-700-normal.woff2?inline";

const THAI = "U+0E01-0E5B, U+200C-200D, U+25CC";

/** Fonts for the bar on the SGS page, under names that cannot change how SGS itself looks. */
export function addFonts() {
  const fonts: [string, string, string][] = [
    [promptThai400, "400", THAI],
    [promptThai700, "700", THAI],
    [interLatin400, "400", "U+0000-00FF, U+2018-201D"],
    [interLatin700, "700", "U+0000-00FF, U+2018-201D"],
  ];
  for (const [data, weight, unicodeRange] of fonts) {
    const bytes = Uint8Array.from(atob(data.slice(data.indexOf(",") + 1)), (char) => char.charCodeAt(0));
    document.fonts.add(new FontFace("SGS QuickSync", bytes, { weight, unicodeRange }));
  }
}
