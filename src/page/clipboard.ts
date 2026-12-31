/** Reads the clipboard the older way, which needs no question and no focus. Fails when the browser does not allow it. */
export function pasteInto(root: ShadowRoot | HTMLElement): string {
  const field = document.createElement("textarea");
  field.style.cssText = "position:fixed;opacity:0";
  root.append(field);
  field.focus();
  const pasted = document.execCommand("paste");
  const text = field.value;
  field.remove();
  if (!pasted) throw new Error("The clipboard cannot be read");
  return text;
}

/** Copies the older way, without asking for permission in the name of SGS. Answers whether it worked. */
export function copyFrom(root: ShadowRoot | HTMLElement, text: string): boolean {
  const had = (root instanceof ShadowRoot ? root : document).activeElement as HTMLElement | null;
  const field = document.createElement("textarea");
  field.style.cssText = "position:fixed;opacity:0";
  field.value = text;
  root.append(field);
  field.select();
  const done = document.execCommand("copy");
  field.remove();
  had?.focus();
  return done;
}
