"use client";
import { createContext, useContext, useMemo, type CSSProperties, type ReactNode } from "react";
import { PHONE, useBox, useMedia } from "@/lib/useBox";
import { cn } from "@/lib/utils";
import type { SuitName } from "./Suit";
import { ChipRack } from "./table/ChipRack";
import { phoneSeats, seatPoints, tableBox, type PhoneSeat, type PhoneSeating, type TableShape } from "./table/geometry";
import { TableLight } from "./table/TableLight";
import { TableTop } from "./table/TableTop";

/** Card widths (px) that fit the table as it is drawn right now. */
export interface TableSizes {
  phone: boolean;
  /** Community cards. */
  board: number;
  /** Hole cards turned up at a seat. */
  hole: number;
  /** Face-down cards at a seat (0 = no room for them). */
  back: number;
}
/** Phones: half the width of the widest action plate, plus a little air. */
const PLATE_HALF = 56;
const SizesContext = createContext<TableSizes>({ phone: false, board: 64, hole: 42, back: 28 });
export const useTableSizes = () => useContext(SizesContext);

/**
 * The table seen from the dealer's chair. Tablets and desktops show the whole table; phones show
 * its far side, with the near edge running off the bottom of the picture. Players sit along the
 * rail, clockwise from the dealer's left; seat content is provided by the caller.
 */
export function PokerTable({
  center,
  board,
  seats,
  bets,
  collecting = false,
  gone,
  print,
  phoneFit = "",
  boardAt = 0.53,
}: {
  /** Pot, street and notes in the middle of the table. */
  center?: ReactNode;
  /** Community cards, spread in front of the dealer. */
  board?: ReactNode;
  seats: ReactNode[];
  /** Bets in front of each seat (between the seat and the pot). */
  bets?: (ReactNode | null)[];
  /** Animate the bets sliding into the pot. */
  collecting?: boolean;
  /** Phones: seats that leave the table to make room for the hands that are left. */
  gone?: boolean[];
  /** Suit printed on the cloth. */
  print?: SuitName | null;
  /** Phones: `[--rest:…] [--min:…] [--max:…]`, see .phone-table in globals.css. */
  phoneFit?: string;
  /** Tablets and up: centre line of the board, as a share of the table's height. */
  boardAt?: number;
}) {
  const [ref, { w, h }] = useBox<HTMLDivElement>();
  // Nothing is placed before the table has a real size, or everyone would fly in from the corner.
  const ready = w >= 40;
  const phone = useMedia(PHONE);
  const shape: TableShape = phone ? "arch" : "stadium";
  const rail = phone ? 14 : Math.round(Math.min(26, Math.max(18, w * 0.032)));

  const staying = seats.map((_, i) => i).filter((i) => !(phone && gone?.[i]));
  const left = staying.length;
  // Eight or nine players on a small phone: name plates only.
  const slim = phone && !!bets && left >= 8 && h < 370;
  const sizes = useMemo<TableSizes>(
    () =>
      phone
        ? { phone, board: Math.min(62, (w - 56) / 5, h * 0.2), hole: left <= 2 ? 54 : left === 3 ? 50 : left === 4 ? Math.min(43, w * 0.108) : 36, back: slim ? 0 : 23 }
        : { phone, board: Math.min(92, Math.max(50, w * 0.094)), hole: Math.min(60, Math.max(36, w * 0.064)), back: Math.min(36, Math.max(24, w * 0.038)) },
    [phone, w, h, left, slim],
  );

  // Seats and the spot for every bet. Phones keep the bottom band free for the board.
  const boardBand = board ? sizes.board * 1.64 + 16 : 0;
  const seating: PhoneSeating = gone ? "hands" : bets ? "bets" : "amounts";
  const hasBoard = !!board;
  // Large tables: the board steps back while bets are flying and comes forward at showdown.
  const zoom = !phone && bets && !gone ? 0.82 : 1;
  const cards = useMemo(() => (hasBoard ? { w: sizes.board * 5.28 * zoom, h: sizes.board * 1.4 * zoom, y: h * boardAt } : null), [hasBoard, sizes.board, zoom, h, boardAt]);
  const places = useMemo<PhoneSeat[]>(() => {
    if (w === 0 || left === 0) return [];
    if (phone) {
      const half = seating === "hands" ? { x: sizes.hole + 2, y: sizes.hole * 0.7 + 14 } : seating === "bets" ? { x: 28, y: slim ? 13 : 30 } : { x: 28, y: 30 };
      return phoneSeats(seating, left, w, half, half.y + 20, h - boardBand - half.y - 6);
    }
    // Clear distance from a seat to its bet, sideways and up/down (plate + half the amount).
    const reach = cards ? { x: Math.max(80, w * 0.113), y: Math.max(54, h * 0.128) } : { x: Math.max(96, w * 0.142), y: Math.max(56, h * 0.128) };
    // Hands that are turned up come in from the rail a little.
    const inset = rail + Math.min(46, h * 0.085) + (seating === "hands" ? sizes.hole * 0.34 : 0);
    return seatPoints(tableBox("stadium", w, h, inset), left).map((p) => {
      const d = Math.min(reach.x / Math.max(0.01, Math.abs(p.nx)), reach.y / Math.max(0.01, Math.abs(p.ny)));
      const bet = { x: p.x + p.nx * d, y: p.y + p.ny * d };
      // Never on top of the community cards: go past them on the player's side.
      if (cards && Math.abs(bet.x - w / 2) < cards.w / 2 + 42 && Math.abs(bet.y - cards.y) < cards.h / 2 + 16) bet.y = cards.y + (p.ny < -0.3 ? 1 : -1) * (cards.h / 2 + 16);
      return { x: p.x, y: p.y, bet };
    });
  }, [phone, w, h, rail, left, seating, slim, sizes.hole, boardBand, cards]);
  const mid = { x: w / 2, y: phone ? (h - boardBand + (seats.length > 0 ? 56 : 12)) / 2 : h * 0.5 };

  return (
    <SizesContext.Provider value={sizes}>
      <div ref={ref} data-table className={cn("relative w-full max-sm:phone-table sm:h-[clamp(19rem,calc(100svh-35.5rem),66vw)] lg:aspect-[1.5] lg:h-auto", phoneFit)}>
        <TableTop shape={shape} w={w} h={h} rail={rail} lineInset={phone ? undefined : rail + Math.min(90, h * 0.165)} print={print} />
        <TableLight shape={shape} w={w} h={h} rail={rail} />
        {!phone && ready && (
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2" style={{ marginBottom: rail * 0.2 }}>
            <ChipRack width={Math.min(250, w * 0.3)} />
          </div>
        )}

        {board ? (
          <>
            <div
              className={cn("absolute w-max -translate-x-1/2", phone ? "-translate-y-1/2" : "-translate-y-full")}
              style={{ left: mid.x, top: phone ? mid.y : cards!.y - cards!.h / 2 - Math.max(12, h * 0.03) }}
            >
              {center}
            </div>
            <div
              data-board
              className={cn("absolute w-max -translate-x-1/2 transition-transform duration-500", phone ? "bottom-2.5" : "-translate-y-1/2")}
              style={{ left: mid.x, top: phone ? undefined : cards!.y, transform: zoom === 1 ? undefined : `scale(${zoom})` }}
            >
              {board}
            </div>
          </>
        ) : (
          <div className="absolute w-max -translate-x-1/2 -translate-y-1/2" style={{ left: mid.x, top: mid.y }}>
            {center}
          </div>
        )}

        {ready && bets?.map((bet, i) => {
          const p = places[staying.indexOf(i)];
          if (!bet || !p) return null;
          // Chips go in over the line, in front of the player; collecting slides them to the pot.
          const x = collecting ? mid.x : p.bet.x;
          const y = collecting ? mid.y : p.bet.y;
          return (
            <div key={`b${i}`} data-bet={i} className={cn("absolute w-max -translate-x-1/2 -translate-y-1/2 transition-all duration-500 ease-in", collecting && "opacity-0")} style={{ left: x, top: y }}>
              {bet}
            </div>
          );
        })}

        {ready && seats.map((seat, i) => {
          const p = places[staying.indexOf(i)];
          // Phones: how far the action plate of a seat at the edge moves in, to stay on the screen.
          const nudge = phone && p ? Math.min(w - PLATE_HALF, Math.max(PLATE_HALF, p.x)) - p.x : 0;
          return (
            <div
              key={i}
              data-seat={i}
              className={cn("absolute w-max -translate-x-1/2 -translate-y-1/2 transition-[left,top,opacity] duration-500 ease-out", !p && "pointer-events-none opacity-0")}
              style={{ left: p?.x ?? mid.x, top: p?.y ?? 0, "--nudge": `${nudge}px` } as CSSProperties}
              aria-hidden={!p}
            >
              {seat}
            </div>
          );
        })}
      </div>
    </SizesContext.Provider>
  );
}
