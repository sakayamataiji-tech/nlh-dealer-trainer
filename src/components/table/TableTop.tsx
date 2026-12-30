import { useId, type CSSProperties } from "react";
import { SUIT_PATH, type SuitName } from "@/components/Suit";
import { pathOf, tableBox, type TableShape } from "./geometry";

const stop = (color: string): CSSProperties => ({ stopColor: color });

/**
 * The table itself, drawn at its real size: padded rail, cloth under one lamp, suited weave and
 * the printed betting line. With `quarters` the cloth is sewn from four pieces (home screen).
 * Purely decorative and static; the moving light lives in <TableLight>.
 */
export function TableTop({
  shape,
  w,
  h,
  rail,
  radius,
  lineInset,
  print,
  quarters,
}: {
  shape: TableShape;
  w: number;
  h: number;
  /** Rail thickness in px. */
  rail: number;
  radius?: number;
  /** Distance of the betting line from the outer edge; omit for no line. */
  lineInset?: number;
  /** Suit printed tone-on-tone in the middle of the cloth. */
  print?: SuitName | null;
  /** Top-left, top-right, bottom-left, bottom-right. */
  quarters?: readonly SuitName[];
}) {
  const id = useId();
  const url = (k: string) => `url(#${id}${k})`;
  if (w < 40 || h < 40) return null;
  const at = (inset: number) => pathOf(shape, tableBox(shape, w, h, inset, radius));
  const outer = at(0);
  const inner = at(rail);
  const lamp = `translate(${w / 2} ${h * (shape === "arch" ? 0.5 : 0.44)}) scale(${w * 0.6} ${h * (shape === "arch" ? 0.74 : 0.72)})`;
  const printSize = Math.min(w, h) * (shape === "arch" ? 0.7 : 0.62);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="pointer-events-none absolute inset-0 overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}rail`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#38323a" />
          <stop offset="0.2" stopColor="#262229" />
          <stop offset="1" stopColor="#151318" />
        </linearGradient>
        <linearGradient id={`${id}edge`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.4" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.07" />
        </linearGradient>
        <radialGradient id={`${id}cloth`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform={lamp}>
          <stop offset="0" style={stop("var(--lit)")} />
          <stop offset="0.52" style={stop("var(--cloth)")} />
          <stop offset="1" style={stop("var(--deep)")} />
        </radialGradient>
        <radialGradient id={`${id}lamp`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform={lamp}>
          <stop offset="0" stopColor="#fff" stopOpacity="0.17" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.02" />
          <stop offset="0.72" stopColor="#000" stopOpacity="0.12" />
          <stop offset="1" stopColor="#000" stopOpacity="0.5" />
        </radialGradient>
        {/* Speed cloth: tiny suits woven all over. */}
        <pattern id={`${id}weave`} width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          {(["spade", "heart", "club", "diamond"] as const).map((s, i) => (
            <path key={s} d={SUIT_PATH[s]} fill="#fff" opacity="0.05" transform={`translate(${(i % 2) * 13 + 3.5} ${Math.floor(i / 2) * 13 + 3.5}) scale(0.06)`} />
          ))}
        </pattern>
        <clipPath id={`${id}clip`}>
          <path d={inner} />
        </clipPath>
      </defs>

      {shape === "stadium" && <path d={outer} fill="#000" opacity="0.55" transform={`translate(0 ${h * 0.045})`} style={{ filter: `blur(${Math.round(h * 0.045)}px)` }} />}

      {/* Rail: padded leather. The highlight is one blurred stroke along the crown of the padding. */}
      <path d={outer} fill={url("rail")} />
      <path d={at(rail * 0.36)} fill="none" stroke={url("edge")} strokeWidth={rail * 0.34} opacity="0.7" style={{ filter: `blur(${(rail * 0.16).toFixed(1)}px)` }} />
      <path d={at(0.75)} fill="none" stroke={url("edge")} strokeWidth="1" />
      <path d={at(rail - rail * 0.24)} fill="none" stroke="#fff" strokeOpacity="0.2" strokeWidth="1" strokeDasharray="5 4" />

      {/* Cloth */}
      <g clipPath={url("clip")}>
        {quarters ? (
          <>
            {quarters.map((suit, i) => (
              <g key={suit} data-cloth={suit}>
                <rect x={i % 2 ? w / 2 : 0} y={i > 1 ? h / 2 : 0} width={w / 2} height={h / 2} style={{ fill: "var(--cloth)" }} />
              </g>
            ))}
            <rect width={w} height={h} fill={url("lamp")} />
          </>
        ) : (
          <rect width={w} height={h} fill={url("cloth")} />
        )}
        <rect width={w} height={h} fill={url("weave")} />
        {print && (
          <path
            d={SUIT_PATH[print]}
            fill="#fff"
            opacity="0.05"
            transform={`translate(${w / 2 - printSize / 2} ${h * (shape === "arch" ? 0.56 : 0.5) - printSize / 2}) scale(${printSize / 100})`}
          />
        )}
        {quarters && (
          <>
            <path d={`M${w / 2} 0V${h}M0 ${h / 2}H${w}`} stroke="#000" strokeOpacity="0.4" strokeWidth="2.5" />
            <path d={`M${w / 2 + 2} 0V${h}M0 ${h / 2 + 2}H${w}`} stroke="#fff" strokeOpacity="0.13" strokeWidth="1" />
          </>
        )}
        {/* The rail's shadow on the cloth */}
        <path d={inner} fill="none" stroke="#000" strokeOpacity="0.75" strokeWidth={rail * 0.9} style={{ filter: `blur(${(rail * 0.4).toFixed(1)}px)` }} />
      </g>
      {lineInset && <path d={at(lineInset)} fill="none" stroke="var(--color-ivory)" strokeOpacity="0.26" strokeWidth="1.5" />}
    </svg>
  );
}
