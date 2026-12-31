export type Layout = "panel" | "table" | "popup";
export const DEFAULT_LAYOUT: Layout = "panel";

const isLayout = (value: unknown): value is Layout => value === "panel" || value === "table" || value === "popup";

export async function getLayout(): Promise<Layout> {
  const { layout } = await chrome.storage.local.get("layout");
  return isLayout(layout) ? layout : DEFAULT_LAYOUT;
}
export const setLayout = (layout: Layout) => chrome.storage.local.set({ layout });

/** Opens the settings page, which can then bring the teacher back to this tab. `blocked` says that Chrome does not let us work there. */
export const openSettings = (tabId?: number, blocked = false) =>
  chrome.tabs.create({ url: chrome.runtime.getURL(`/options.html${tabId ? `?from=${tabId}${blocked ? "&blocked" : ""}` : ""}`), openerTabId: tabId });
