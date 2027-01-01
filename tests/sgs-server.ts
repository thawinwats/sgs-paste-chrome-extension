import { type SgsPage, sgsPage } from "./sgs-page";

/** A made-up SGS to try the extension on: `bun tests/sgs-server.ts`, then open http://localhost:4173 */
const fresh = (): Record<string, SgsPage> => ({
  "/": { kind: "", students: 25, ticked: ["S1", "Midterm"], saved: { "2_S1": "12.0" } },
  "/ten": { kind: "", students: 10, total: 25, ticked: ["S1", "Midterm"] },
  "/q": { kind: "Q", students: 25 },
  "/none": { kind: "", students: 0, ticked: [], group: "** โปรดเลือก **" },
});
let pages = fresh();
/** With ?slow=15 the page loads again only after 15 seconds. SGS drops this box on the first save when the address has ?drop. */
const DROPPED = ["7_S1", "7_Midterm"];
let drops = 0;

const script = `
  const send = (body) => fetch(location.href, { method: "POST", body: JSON.stringify(body) }).then(() => setTimeout(() => location.reload(), Number(new URLSearchParams(location.search).get("slow") ?? 0) * 1000));
  const CheckValue = () => {}, changed = () => {};
  const check = (on, field) => document.querySelectorAll('input[id$="_' + field + '"]').forEach((box) => (box.disabled = !on));
  // As in SGS: this link changes the table without loading the page again.
  const __doPostBack = async () => {
    await fetch(location.href, { method: "POST", body: JSON.stringify({ size: Number(document.querySelector('[id$="__PageSize"]').value) }) });
    const next = new DOMParser().parseFromString(await (await fetch(location.href)).text(), "text/html");
    document.querySelector("#ctl00_PageContent_UpdatePanel1").innerHTML = next.querySelector("#ctl00_PageContent_UpdatePanel1").innerHTML;
  };
  document.addEventListener("click", ({ target }) => target.id.endsWith("SaveButton") && send({ boxes: [...document.querySelectorAll('input[id*="_ctl"][type=text]')].map((box) => [box.id.split("_ctl").pop(), box.value]) }));
`;
const style = `body{font:13px Tahoma,sans-serif;margin:0;padding:12px}#scores{border-collapse:collapse;width:100%}#scores>tbody>tr>*{border-bottom:1px solid #ddd;padding:1px 6px;text-align:left;white-space:nowrap}.tch{background:#d6efef}`;

export const serve = (port = 4173) =>
  Bun.serve({
    port,
    async fetch(request) {
      const { pathname, searchParams } = new URL(request.url);
      if (pathname === "/reset") {
        pages = fresh();
        drops = 0;
      }
      const page = pages[pathname];
      if (!page) return new Response("<title>SGS</title><p>หน้าหลัก", { headers: { "content-type": "text/html; charset=utf-8" } });
      if (request.method === "POST") {
        const body: { boxes?: [string, string][]; size?: number } = await request.json();
        if (body.size) page.students = Math.min(body.size, page.total ?? page.students);
        const saved: Record<string, string> = {};
        for (const [name, value] of body.boxes ?? []) {
          const key = name.replace(/^0(?=\d_)/, "");
          if (searchParams.has("drop") && drops < DROPPED.length && DROPPED.includes(key) && value) drops++;
          else if (value) saved[key] = page.kind || !/^\d+$/.test(value) ? value : `${value}.0`;
        }
        if (body.boxes) page.saved = saved;
        return new Response();
      }
      return new Response(
        `<!doctype html><meta charset="utf-8"><title>SGS จำลอง</title><style>${style}</style><p>หน้า SGS จำลอง ข้อมูลสมมติ</p>${sgsPage(page)}<script>${script}</script>`,
        { headers: { "content-type": "text/html; charset=utf-8" } },
      );
    },
  });

if (import.meta.main) console.log(`http://localhost:${serve().port}`);
