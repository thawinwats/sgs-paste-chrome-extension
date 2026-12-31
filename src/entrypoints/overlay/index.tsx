import { render } from "preact";
import { fromTable, getJob } from "../../page/from-table";
import { TableBar } from "../../ui/table-bar";
import css from "../../ui/ui.css?inline";
import { addFonts } from "../../ui/fonts-in-page";

const NAME = "sgs-quicksync";

/** The layout on the table: a bar at the bottom of the SGS page, and the new scores over its boxes. */
export default defineUnlistedScript({
  async main() {
    const old = document.querySelector(NAME);
    const job = await getJob();
    // SGS replaced only a part of the page, so the bar that asked for it is still here.
    if (old && job) return;
    old?.remove();

    const host = document.createElement(NAME);
    // The page's own styles must not reach the bar.
    host.style.cssText = "all:initial;position:absolute;left:0;top:0;width:0;height:0;z-index:2147483647";
    const root = host.attachShadow({ mode: "open" });
    host.lang = "th";
    // Typing in the bar is not for SGS.
    for (const type of ["keydown", "keyup", "keypress"]) root.addEventListener(type, (event) => event.stopPropagation());
    const style = document.createElement("style");
    style.textContent = css;
    const app = document.createElement("div");
    root.append(style, app);
    document.documentElement.append(host);
    addFonts();

    // Room to scroll the last students out from under the bar.
    const { paddingBottom } = document.body.style;
    const height = new ResizeObserver(() => {
      document.body.style.paddingBottom = `${(app.querySelector<HTMLElement>(".bar")?.offsetHeight ?? 0) + 40}px`;
    });

    const close = () => {
      render(null, app);
      height.disconnect();
      host.remove();
      document.body.style.paddingBottom = paddingBottom;
      chrome.storage.local.onChanged.removeListener(changed);
    };
    const changed = ({ layout }: { [key: string]: chrome.storage.StorageChange }) => layout && layout.newValue !== "table" && close();
    chrome.storage.local.onChanged.addListener(changed);
    render(<TableBar page={fromTable(root)} job={job} onClose={close} />, app);
    const bar = app.querySelector(".bar");
    if (bar) height.observe(bar);
  },
});
