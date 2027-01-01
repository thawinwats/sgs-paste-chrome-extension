import { getLayout, openSettings } from "../core/settings";
import type { Job } from "../core/use-sync";
import { showAllIn } from "../page/show-all";

export type Ask = { ask: "job" } | { ask: "keep"; job: Job | null } | { ask: "settings" } | { ask: "all"; total: number };

export default defineBackground(() => {
  const applySaved = async () => {
    const layout = await getLayout();
    // Chrome opens the small window by itself, and the click below never reaches us.
    await chrome.action.setPopup({ popup: layout === "popup" ? "mini.html" : "" });
    await chrome.sidePanel.setOptions({ path: "sidepanel.html", enabled: layout === "panel" });
  };
  chrome.runtime.onInstalled.addListener(applySaved);
  chrome.runtime.onStartup.addListener(applySaved);
  chrome.storage.local.onChanged.addListener(({ layout }) => layout && applySaved());

  const key = (tabId: number) => `job-${tabId}`;
  const openOnTable = (tabId: number) => chrome.scripting.executeScript({ target: { tabId }, files: ["/overlay.js"] });

  chrome.action.onClicked.addListener(async ({ id }) => {
    if (!id) return;
    // Chrome opens the panel only straight after the click, so there is no time to look up the layout.
    // The panel is turned off for the layout on the table, and then this fails.
    const isPanel = await chrome.sidePanel.open({ tabId: id }).then(() => true, () => false);
    // A panel that was open already gets no click of its own. A new one is not listening yet.
    if (isPanel) return void chrome.runtime.sendMessage("icon").catch(() => {});
    await chrome.storage.session.remove(key(id));
    // Chrome allows no extension on its own pages, such as a new tab.
    await openOnTable(id).catch(() => openSettings(id, true));
  });

  // Saving loads the SGS page again and takes our bar away. Put it back, so that it can check the scores.
  chrome.tabs.onUpdated.addListener(async (tabId, { status }) => {
    if (status !== "complete") return;
    const kept = await chrome.storage.session.get(key(tabId));
    if (kept[key(tabId)]) await openOnTable(tabId).catch(() => chrome.storage.session.remove(key(tabId)));
  });
  chrome.tabs.onRemoved.addListener((tabId) => chrome.storage.session.remove(key(tabId)));

  chrome.runtime.onMessage.addListener((message: Ask, sender, answer) => {
    const tabId = sender.tab?.id;
    if (!tabId || sender.id !== chrome.runtime.id) return;
    const run = async () => {
      if (message.ask === "settings") return void (await openSettings(tabId));
      if (message.ask === "job") return ((await chrome.storage.session.get(key(tabId)))[key(tabId)] as Job) ?? null;
      if (message.ask === "all") return showAllIn(tabId, message.total);
      // Kept in memory only, and gone as soon as the scores are checked.
      if (message.job) await chrome.storage.session.set({ [key(tabId)]: message.job });
      else await chrome.storage.session.remove(key(tabId));
    };
    void run().then((result) => answer(result ?? null));
    return true;
  });
});
