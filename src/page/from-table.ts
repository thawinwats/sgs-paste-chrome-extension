import type { Ask } from "../entrypoints/background";
import type { Job, SgsPage } from "../core/use-sync";
import { checkPage, fillPage, readPage, showAll } from "./in-page";

export const ask = <Answer>(message: Ask): Promise<Answer> => chrome.runtime.sendMessage(message);
export const getJob = () => ask<Job | null>({ ask: "job" });

/** Copies without asking for permission in the name of SGS. */
export function copyInPage(root: ShadowRoot, text: string) {
  const had = root.activeElement as HTMLElement | null;
  const field = document.createElement("textarea");
  field.style.cssText = "position:fixed;opacity:0";
  field.value = text;
  root.append(field);
  field.select();
  document.execCommand("copy");
  field.remove();
  had?.focus();
}

/** Reaches the SGS page from inside it. `root` is where our own elements live. */
export const fromTable = (root: ShadowRoot): SgsPage => ({
  clipboard: async () => {
    // Asking the page's own clipboard would show a permission question from SGS.
    const field = document.createElement("textarea");
    field.style.cssText = "position:fixed;opacity:0";
    root.append(field);
    field.focus();
    const pasted = document.execCommand("paste");
    const text = field.value;
    field.remove();
    if (!pasted) throw new Error("The clipboard cannot be read");
    return text;
  },
  read: async () => readPage(),
  fill: async (tasks, save) => fillPage(tasks, save),
  check: async (tasks) => checkPage(tasks),
  showAll: async (total) => showAll(total),
  keep: async (job) => void (await ask({ ask: "keep", job })),
});
