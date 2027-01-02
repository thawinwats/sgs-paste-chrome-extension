export type Layout = "panel" | "table" | "popup";
export const DEFAULT_LAYOUT: Layout = "panel";

const isLayout = (value: unknown): value is Layout => value === "panel" || value === "table" || value === "popup";

export async function getLayout(): Promise<Layout> {
  const { layout } = await chrome.storage.local.get("layout");
  return isLayout(layout) ? layout : DEFAULT_LAYOUT;
}
export const setLayout = (layout: Layout) => chrome.storage.local.set({ layout });

/** Whether the teacher looks at the scores before they go in. `now` still stops when something does not fit. */
export type Way = "check" | "now";
export const DEFAULT_WAY: Way = "check";
export const getWay = async (): Promise<Way> => ((await chrome.storage.local.get("way")).way === "now" ? "now" : DEFAULT_WAY);
export const setWay = (way: Way) => chrome.storage.local.set({ way });
/** The switch in our layouts and the settings page change the same thing, so each follows the other. */
export function onWay(changed: (way: Way) => void) {
  const listen = ({ way }: { [key: string]: chrome.storage.StorageChange }) => way && changed(way.newValue === "now" ? "now" : "check");
  chrome.storage.local.onChanged.addListener(listen);
  return () => chrome.storage.local.onChanged.removeListener(listen);
}

/** Whether our list shows every student, or only the ones to look at. */
export const getEveryone = async () => (await chrome.storage.local.get("everyone")).everyone === true;
export const setEveryone = (everyone: boolean) => chrome.storage.local.set({ everyone });

/** Where the teacher left the small window, from the left and the top of the page's visible part. */
export type Place = { x: number; y: number };
export const getPlace = async (): Promise<Place | null> => (await chrome.storage.local.get<{ place?: Place }>("place")).place ?? null;
export const setPlace = (place: Place) => chrome.storage.local.set({ place });

/** Opens the settings page, which can then bring the teacher back to this tab. `blocked` says that Chrome does not let us work there. */
export const openSettings = (tabId?: number, blocked = false) =>
  chrome.tabs.create({ url: chrome.runtime.getURL(`/options.html${tabId ? `?from=${tabId}${blocked ? "&blocked" : ""}` : ""}`), openerTabId: tabId });
