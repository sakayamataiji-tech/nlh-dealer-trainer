"use client";
import { createContext, useContext, type CSSProperties } from "react";
import { pathOf, tableBox, type TableShape } from "./geometry";

/**
 * The light set into the rail. While a question is open it runs once around the table, clockwise
 * from the dealer: green while the answer would still be FAST, ivory after that, and when the
 * lap is complete the answer is SLOW (amber). It then turns green or red with the verdict.
 */
export interface LightState {
  /** Changes with every question, so the lap starts over. */
  id: string;
  /** Seconds for the full lap (the SLOW limit); null = timer not running yet. */
  lap: number | null;
  verdict: "good" | "bad" | null;
  /** Fixed gauge instead of a lap: 0–1 of the way round. */
  gauge?: number | null;
}

export const LightContext = createContext<LightState | null>(null);

export function TableLight({ shape, w, h, rail, radius, light: own }: { shape: TableShape; w: number; h: number; rail: number; radius?: number; light?: LightState }) {
  const ctx = useContext(LightContext);
  const light = own ?? ctx;
  if (w < 40 || h < 40) return null;
  const d = pathOf(shape, tableBox(shape, w, h, rail - 0.5, radius));
  const size = Math.max(2.5, rail * 0.2);
  const color = light?.verdict === "good" ? "var(--color-good)" : light?.verdict === "bad" ? "var(--color-bad)" : "var(--color-ivory)";
  const gauge = light?.gauge;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="pointer-events-none absolute inset-0 overflow-visible" aria-hidden="true" fill="none" strokeLinecap="round">
      {/* Unlit groove */}
      <path d={d} stroke="#000" strokeOpacity="0.62" strokeWidth={size + 2.5} />
      <path d={d} stroke="var(--color-ivory)" strokeOpacity="0.13" strokeWidth={size} />
      {light && !!gauge && (
        <g style={{ stroke: color }}>
          {glow(size).map(([width, opacity]) => (
            <path key={width} d={d} pathLength={1} strokeWidth={width} strokeOpacity={opacity} strokeDasharray={`${gauge} 1`} />
          ))}
        </g>
      )}
      {light && gauge == null && light.lap !== null && !light.verdict && (
        <g key={light.id} style={{ "--lap": `${light.lap}s` } as CSSProperties}>
          {glow(size).map(([width, opacity]) => (
            <path key={width} d={d} pathLength={1} className="light-lap" strokeWidth={width} strokeOpacity={opacity} />
          ))}
        </g>
      )}
      {light?.verdict && gauge == null && (
        <g key={`${light.id}v`} className="light-full" style={{ stroke: color }}>
          {glow(size).map(([width, opacity]) => (
            <path key={width} d={d} strokeWidth={width} strokeOpacity={opacity} />
          ))}
        </g>
      )}
    </svg>
  );
}

/** A glow built from stacked strokes; blur filters on moving parts stall phones. */
const glow = (size: number): [number, number][] => [
  [size * 5.5, 0.1],
  [size * 3, 0.2],
  [size, 1],
];
