import type { SgsPage } from "../core/use-sync";
import { pasteInto } from "./clipboard";
import type { Look } from "../core/types";
import { checkPage, colourBoxes, fillPage, readPage } from "./in-page";
import { showAllIn } from "./show-all";

async function activeTab(): Promise<number> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab?.id ?? 0;
}

/** The side panel stays open while the teacher looks at other tabs, so it has to find its way back. */
export type ExtensionPage = SgsPage & {
  /** Calls back with whether the SGS page we read is behind another tab. */
  onAway(tell: (away: boolean) => void): () => void;
  goBack(): Promise<unknown>;
  /** Colours the boxes in SGS until this layout closes. */
  colour(looks: { id: string; look: Look }[]): void;
  /** The SGS tab, or the one in front when there is none. */
  tab(): Promise<number>;
};

/** Reaches the open SGS page from the side panel or the small window. */
export function fromExtension(): ExtensionPage {
  /** The SGS tab. We stay with it when another tab, such as the score file, comes in front. */
  let sgs = 0;
  const runIn = async <Args extends unknown[], Result>(tabId: number, func: (...args: Args) => Result, ...args: Args) => {
    try {
      const [frame] = await chrome.scripting.executeScript({ target: { tabId }, func, args });
      return (frame?.result ?? null) as Awaited<Result> | null;
    } catch {
      // Chrome does not allow this page, or it is loading.
      return null;
    }
  };
  const activated = (back: () => void) => {
    chrome.tabs.onActivated.addListener(back);
    return () => chrome.tabs.onActivated.removeListener(back);
  };
  // The coloured page connects to us, to notice when we close.
  chrome.runtime.onConnect.addListener(() => {});
  return {
    // The first way fails while the SGS page, not the panel, has the keyboard.
    clipboard: () =>
      navigator.clipboard.readText().catch(() => {
        const had = document.activeElement as HTMLElement | null;
        try {
          return pasteInto(document.body);
        } finally {
          had?.focus();
        }
      }),
    read: async () => {
      const front = await activeTab();
      const inFront = await runIn(front, readPage);
      if (inFront && inFront.status !== "other") {
        sgs = front;
        return inFront;
      }
      const behind = sgs && sgs !== front ? await runIn(sgs, readPage) : null;
      return behind ?? inFront;
    },
    fill: async (tasks) => (await runIn(sgs, fillPage, tasks)) ?? false,
    check: (tasks) => runIn(sgs, checkPage, tasks),
    showAll: (total) => showAllIn(sgs, total),
    keep: async () => {},
    onLoad: (back) => {
      const updated = (id: number, { status }: { status?: string }) => {
        if (status === "complete") void activeTab().then((front) => (id === sgs || id === front) && back());
      };
      chrome.tabs.onUpdated.addListener(updated);
      const stop = activated(back);
      return () => {
        chrome.tabs.onUpdated.removeListener(updated);
        stop();
      };
    },
    onIcon: (back) => {
      const heard = (message: unknown) => {
        if (message === "icon") back();
      };
      chrome.runtime.onMessage.addListener(heard);
      return () => chrome.runtime.onMessage.removeListener(heard);
    },
    onAway: (tell) => activated(() => void activeTab().then((front) => tell(sgs > 0 && front !== sgs))),
    colour: (looks) => void (sgs && runIn(sgs, colourBoxes, looks)),
    tab: async () => sgs || activeTab(),
    goBack: () => chrome.tabs.update(sgs, { active: true }),
  };
}
