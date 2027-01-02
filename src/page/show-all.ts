import { showAll } from "./in-page";

/** The button in SGS is a `javascript:` link. Chrome runs such a link only when the page itself clicks it, so this runs as the page. */
export async function showAllIn(tabId: number, total: number): Promise<boolean> {
  try {
    const [frame] = await chrome.scripting.executeScript({ target: { tabId }, world: "MAIN", func: showAll, args: [total] });
    return frame?.result ?? false;
  } catch {
    return false;
  }
}
