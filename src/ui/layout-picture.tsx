import type { Layout } from "../core/settings";

const Bars = ({ x, y, width, step, count }: { x: number; y: number; width: number; step: number; count: number }) => (
  <>
    {Array.from({ length: count }, (_, at) => (
      <rect key={at} x={x} y={y + at * step} width={width} height="9" rx="2" fill="#fff" />
    ))}
  </>
);

/** A small drawing of where the scores are shown. */
export function LayoutPicture({ layout }: { layout: Layout }) {
  const table = layout === "table";
  const first = layout === "panel" ? 104 : 164;
  return (
    <svg class="pic" viewBox="0 0 240 150" aria-hidden="true">
      <rect width="240" height="150" fill="#fff" />
      <rect width="240" height="14" fill="#dfe1e6" />
      <rect y="14" width={layout === "panel" ? 164 : 240} height="10" fill="#0f7f86" />
      {Array.from({ length: 8 }, (_, row) => (
        <g key={row}>
          <rect x="10" y={34 + row * 14} width="58" height="5" rx="2" fill="#c9ccd3" />
          {[0, 28].map((x) => (
            <rect key={x} x={first + x} y={31 + row * 14} width="20" height="10" rx="2" fill={table ? "#c7d2fe" : "#fff"} stroke={table ? "#4f46e5" : "#a9b0ba"} />
          ))}
        </g>
      ))}
      {layout === "panel" && (
        <>
          <rect x="164" y="14" width="76" height="136" fill="#e0e7ff" />
          <rect x="171" y="21" width="44" height="6" rx="2" fill="#1d1d1f" />
          <Bars x={171} y={35} width={62} step={13} count={7} />
          <rect x="171" y="131" width="62" height="12" rx="4" fill="#4f46e5" />
        </>
      )}
      {table && (
        <>
          <rect x="8" y="124" width="224" height="20" rx="6" fill="#fff" stroke="#b9bcc6" />
          <rect x="16" y="131" width="80" height="6" rx="2" fill="#1d1d1f" />
          <rect x="182" y="128" width="44" height="12" rx="4" fill="#4f46e5" />
        </>
      )}
      {layout === "popup" && (
        <>
          <rect x="146" y="18" width="86" height="98" rx="8" fill="#e0e7ff" stroke="#b9bcc6" />
          <rect x="154" y="26" width="44" height="6" rx="2" fill="#1d1d1f" />
          <Bars x={154} y={39} width={70} step={13} count={4} />
          <rect x="154" y="97" width="70" height="12" rx="4" fill="#4f46e5" />
        </>
      )}
    </svg>
  );
}
