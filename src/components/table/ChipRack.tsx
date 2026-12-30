import { useId } from "react";

/** Standard card-room colours: 1 white, 5 red, 25 green, 100 black, 500 purple. */
export const CHIP_COLORS = ["#efe9dc", "#c02a3a", "#14825a", "#23252d", "#6b3fae"] as const;

const TUBES = [0, 0, 1, 1, 1, 2, 2, 3, 4] as const;
const CHIPS = 11;

/** The dealer's chip tray, at the dealer's seat. Decoration only. */
export function ChipRack({ width }: { width: number }) {
  const id = useId();
  const W = 270;
  const H = 74;
  const tube = 26;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={width} height={(width * H) / W} aria-hidden="true" className="block overflow-visible">
      <defs>
        <linearGradient id={`${id}body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a0a0d" />
          <stop offset="1" stopColor="#25252c" />
        </linearGradient>
        <linearGradient id={`${id}round`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.62" />
          <stop offset="0.36" stopColor="#fff" stopOpacity="0.2" />
          <stop offset="0.62" stopColor="#000" stopOpacity="0.04" />
          <stop offset="1" stopColor="#000" stopOpacity="0.68" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} rx="13" fill={`url(#${id}body)`} />
      <rect x="0.5" y="0.5" width={W - 1} height={H - 1} rx="12.5" fill="none" stroke="#fff" strokeOpacity="0.16" />
      {TUBES.map((c, i) => {
        const x = 13 + i * (tube + 1.25);
        const top = 9 + [10, 0, 5, 0, 0, 0, 5, 0, 15][i];
        const chips = Math.min(CHIPS, Math.floor((H - 9 - top) / 5));
        return (
          <g key={i}>
            <rect x={x} y="8" width={tube} height={H - 16} rx="4" fill="#000" opacity="0.55" />
            {Array.from({ length: chips }, (_, k) => {
              const y = H - 9 - (k + 1) * 5;
              return (
                <g key={k}>
                  <rect x={x + 1} y={y} width={tube - 2} height="4.4" rx="1" fill={CHIP_COLORS[c]} />
                  <rect x={x + 9 + ((k * 7 + i * 5) % 6)} y={y} width="5" height="4.4" fill={c === 0 ? "#2b57b8" : "#f4efe4"} opacity="0.92" />
                </g>
              );
            })}
            <rect x={x} y="8" width={tube} height={H - 16} rx="4" fill={`url(#${id}round)`} />
          </g>
        );
      })}
    </svg>
  );
}
