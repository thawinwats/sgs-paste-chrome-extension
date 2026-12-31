import type { SgsPage } from "../core/use-sync";
import { checkPage, fillPage, readPage, showAll } from "./in-page";

export async function activeTab(): Promise<number> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab?.id ?? 0;
}

/** Reaches the open SGS page from the side panel or the small window. */
export function fromExtension(): SgsPage {
  /** The tab the scores were read for. Filling and checking stay on it when another tab comes in front. */
  let tabId = 0;
  const run = async <Args extends unknown[], Result>(func: (...args: Args) => Result, ...args: Args) => {
    try {
      const [frame] = await chrome.scripting.executeScript({ target: { tabId }, func, args });
      return (frame?.result ?? null) as Awaited<Result> | null;
    } catch {
      // Chrome does not allow this page, or it is loading.
      return null;
    }
  };
  return {
    clipboard: () => navigator.clipboard.readText(),
    read: async () => {
      tabId = await activeTab();
      return run(readPage);
    },
    fill: async (tasks, save) => (await run(fillPage, tasks, save)) ?? false,
    check: (tasks) => run(checkPage, tasks),
    showAll: async (total) => (await run(showAll, total)) ?? false,
    keep: async () => {},
    onLoad: (back) => {
      const updated = (id: number, { status }: { status?: string }) => {
        if (status === "complete") void activeTab().then((active) => id === active && back());
      };
      const activated = () => back();
      chrome.tabs.onUpdated.addListener(updated);
      chrome.tabs.onActivated.addListener(activated);
      return () => {
        chrome.tabs.onUpdated.removeListener(updated);
        chrome.tabs.onActivated.removeListener(activated);
      };
    },
  };
}
