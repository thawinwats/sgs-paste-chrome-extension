import type { Ask } from "../entrypoints/background";
import type { Job, SgsPage } from "../core/use-sync";
import { checkPage, fillPage, readPage, showAll } from "./in-page";

export const ask = <Answer>(message: Ask): Promise<Answer> => chrome.runtime.sendMessage(message);
export const getJob = () => ask<Job | null>({ ask: "job" });

/** Reaches the SGS page from inside it. `root` is where our own elements live. */
export const fromTable = (root: ShadowRoot): SgsPage => ({
  clipboard: async () => {
    // Asking the page's own clipboard would show a permission question from SGS.
    const field = document.createElement("textarea");
    field.style.cssText = "position:fixed;opacity:0";
    root.append(field);
    field.focus();
    document.execCommand("paste");
    const text = field.value;
    field.remove();
    return text;
  },
  read: async () => readPage(),
  fill: async (tasks, save) => fillPage(tasks, save),
  check: async (tasks) => checkPage(tasks),
  showAll: async (total) => showAll(total),
  keep: async (job) => void (await ask({ ask: "keep", job })),
});
