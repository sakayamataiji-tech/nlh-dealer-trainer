/**
 * Table outlines and seat placement, in the dealer's view: the dealer sits at the bottom
 * centre and everything runs clockwise, starting at the dealer's left hand.
 *
 *  - "stadium": the whole table (tablets, desktops).
 *  - "arch": phones. Only the far side of the table is drawn; the near edge is the screen itself.
 *    Seats go on three sides (left, far, right), see phoneSeats().
 */
export type TableShape = "stadium" | "arch";

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Corner radius. */
  r: number;
}

export interface TablePoint {
  x: number;
  y: number;
  /** Unit vector pointing onto the table (away from the rail). */
  nx: number;
  ny: number;
}

type Segment =
  | { kind: "line"; x: number; y: number; dx: number; dy: number; len: number; nx: number; ny: number }
  | { kind: "arc"; cx: number; cy: number; r: number; from: number; len: number };

const HALF_PI = Math.PI / 2;

const line = (x: number, y: number, tx: number, ty: number): Segment => {
  const len = Math.hypot(tx - x, ty - y) || 1e-6;
  const dx = (tx - x) / len;
  const dy = (ty - y) / len;
  // Walking clockwise, the table is on the right-hand side.
  return { kind: "line", x, y, dx, dy, len, nx: -dy, ny: dx };
};
/** Quarter turn, clockwise on screen (angles grow clockwise because y points down). */
const quarter = (cx: number, cy: number, r: number, from: number): Segment => ({ kind: "arc", cx, cy, r, from, len: r * HALF_PI });

/** Box of a table `w` × `h`, `inset` px inside its outer edge. */
export function tableBox(shape: TableShape, w: number, h: number, inset = 0, radius?: number): Box {
  const outer = shape === "stadium" ? (radius ?? Math.min(w, h) / 2) : (radius ?? Math.min(w * 0.32, h * 0.5, 130));
  return { x0: inset, y0: inset, x1: w - inset, y1: shape === "stadium" ? h - inset : h, r: Math.max(2, outer - inset) };
}

export function outline(shape: TableShape, { x0, y0, x1, y1, r }: Box): Segment[] {
  const mid = (x0 + x1) / 2;
  const top: Segment[] = [
    quarter(x0 + r, y0 + r, r, Math.PI),
    line(x0 + r, y0, x1 - r, y0),
    quarter(x1 - r, y0 + r, r, 1.5 * Math.PI),
  ];
  if (shape === "arch") return [line(x0, y1, x0, y0 + r), ...top, line(x1, y0 + r, x1, y1)];
  return [
    line(mid, y1, x0 + r, y1),
    quarter(x0 + r, y1 - r, r, HALF_PI),
    line(x0, y1 - r, x0, y0 + r),
    ...top,
    line(x1, y0 + r, x1, y1 - r),
    quarter(x1 - r, y1 - r, r, 0),
    line(x1 - r, y1, mid, y1),
  ];
}

const f = (n: number) => Number(n.toFixed(2));

/** SVG path data for an outline (closed for the stadium, open towards the dealer for the arch). */
export function pathOf(shape: TableShape, box: Box): string {
  const segs = outline(shape, box);
  const s0 = segs[0] as Extract<Segment, { kind: "line" }>;
  let d = `M${f(s0.x)} ${f(s0.y)}`;
  for (const s of segs) {
    if (s.kind === "line") d += `L${f(s.x + s.dx * s.len)} ${f(s.y + s.dy * s.len)}`;
    else d += `A${f(s.r)} ${f(s.r)} 0 0 1 ${f(s.cx + s.r * Math.cos(s.from + HALF_PI))} ${f(s.cy + s.r * Math.sin(s.from + HALF_PI))}`;
  }
  return shape === "stadium" ? `${d}Z` : d;
}

/** Point at `t` (0–1) of the way round an outline, clockwise from the dealer. */
export function pointAt(segs: readonly Segment[], t: number): TablePoint {
  let left = Math.min(1, Math.max(0, t)) * segs.reduce((a, s) => a + s.len, 0);
  for (const s of segs) {
    if (left <= s.len || s === segs[segs.length - 1]) {
      if (s.kind === "line") return { x: s.x + s.dx * left, y: s.y + s.dy * left, nx: s.nx, ny: s.ny };
      const a = s.from + left / s.r;
      return { x: s.cx + s.r * Math.cos(a), y: s.cy + s.r * Math.sin(a), nx: -Math.cos(a), ny: -Math.sin(a) };
    }
    left -= s.len;
  }
  throw new Error("Empty outline");
}

/** Part of the rail used by n players (small tables sit together on the far side). */
//             1  2     3    4     5    6     7    8     9     10
const SPAN = [0, 0.24, 0.4, 0.52, 0.6, 0.66, 0.7, 0.73, 0.75, 0.77];

/** Seat centres round the whole table: evenly spaced along the rail, first player at the dealer's left. */
export function seatPoints(box: Box, n: number): TablePoint[] {
  const segs = outline("stadium", box);
  const span = SPAN[Math.min(n, 10) - 1];
  return Array.from({ length: n }, (_, i) => pointAt(segs, n === 1 ? 0.5 : 0.5 - span / 2 + (span * i) / (n - 1)));
}

/** What stands at a phone seat decides how many players fit on the far side. */
export type PhoneSeating = "bets" | "amounts" | "hands";

/** Players on EACH side for n players; the rest sit across from the dealer. */
const SIDES: Record<PhoneSeating, readonly number[]> = {
  //       0  1  2  3  4  5  6  7  8  9  10
  bets: [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 3], // bets lie on the cloth in front of the seats
  amounts: [0, 0, 0, 0, 0, 1, 1, 2, 2, 2, 3], // amounts hang under the name plates
  hands: [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3], // hole cards turned up
};

export interface PhoneSeat {
  x: number;
  y: number;
  /** Where this player's bet lies. */
  bet: { x: number; y: number };
}

/**
 * Phones: seats on three sides of a `w` px wide table, clockwise from the dealer's left.
 * `half` is half the size of a seat; seats stay between `top` and `bottom` (their centres).
 */
export function phoneSeats(seating: PhoneSeating, n: number, w: number, half: { x: number; y: number }, top: number, bottom: number): PhoneSeat[] {
  const side = SIDES[seating][Math.min(n, 10)];
  const far = n - 2 * side;
  // Centre line of the side seats: just inside the rail, or well inside it when only amounts need room.
  const edge = half.x + (seating === "amounts" ? 22 : seating === "bets" ? 13 : 9);
  const mid = w / 2;
  // Up to three players across sit close together, leaving the corners to the sides.
  const from = far === 1 ? mid : far >= 4 || (side === 0 && far === 3) ? edge : far === 3 ? w * 0.285 : side === 0 ? w * 0.29 : seating === "hands" ? w * 0.374 : w * 0.345;
  // With the corners free, the first side seat moves up next to the far row.
  const first = far >= 4 ? top + (bottom - top) / side : Math.min(top + half.y * 1.7, bottom - (side - 1) * half.y * 2);
  const rowY = (i: number) => (side === 1 ? (far >= 4 ? bottom : (first + bottom) / 2) : first + ((bottom - first) * i) / (side - 1));
  const left: PhoneSeat[] = Array.from({ length: side }, (_, i) => {
    const y = rowY(i);
    // The first bet at the side must clear the bets that came from the far row.
    return { x: edge, y, bet: { x: edge + half.x + 38, y: Math.max(y + 3, i === 0 ? top + half.y + 34 : 0) } };
  });
  const across: PhoneSeat[] = Array.from({ length: far }, (_, i) => {
    const x = far === 1 ? mid : from + ((w - 2 * from) * i) / (far - 1);
    // Follow the curve of the rail a little.
    const y = top + (far >= 4 ? 9 : 0) * Math.pow((x - mid) / (mid - edge), 2);
    return { x, y, bet: { x: x + (mid - x) * 0.06, y: y + half.y + 13 } };
  });
  return [...[...left].reverse(), ...across, ...left.map((s) => ({ x: w - s.x, y: s.y, bet: { x: w - s.bet.x, y: s.bet.y } }))];
}
