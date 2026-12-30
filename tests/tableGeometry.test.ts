import { describe, expect, it } from "vitest";
import { outline, pathOf, phoneSeats, pointAt, seatPoints, tableBox, type PhoneSeating } from "@/components/table/geometry";

const overlap = (a: { x: number; y: number }, b: { x: number; y: number }, half: { x: number; y: number }) =>
  Math.min(2 * half.x - Math.abs(a.x - b.x), 2 * half.y - Math.abs(a.y - b.y));

describe("table geometry", () => {
  it("the outline starts at the dealer and runs clockwise (left, far side, right)", () => {
    const segs = outline("stadium", tableBox("stadium", 900, 600));
    const at = (t: number) => pointAt(segs, t);
    expect(at(0)).toMatchObject({ x: 450, y: 600 });
    expect(at(0.25).x).toBeLessThan(150);
    expect(at(0.5).x).toBeCloseTo(450);
    expect(at(0.5).y).toBeCloseTo(0);
    expect(at(0.75).x).toBeGreaterThan(750);
    // Normals point onto the table.
    expect(at(0.5).ny).toBeCloseTo(1);
    expect(at(0).ny).toBeCloseTo(-1);
  });

  it("the whole table is closed, the phone table is open towards the dealer", () => {
    expect(pathOf("stadium", tableBox("stadium", 900, 600))).toMatch(/Z$/);
    expect(pathOf("arch", tableBox("arch", 390, 300))).not.toMatch(/Z$/);
  });

  it("seats round the whole table are symmetric, inside the box and clear of the dealer", () => {
    for (let n = 2; n <= 10; n++) {
      const pts = seatPoints(tableBox("stadium", 780, 520, 70), n);
      expect(pts).toHaveLength(n);
      pts.forEach((p, i) => {
        const mirror = pts[n - 1 - i];
        expect(p.x + mirror.x).toBeCloseTo(780, 3);
        expect(p.y).toBeCloseTo(mirror.y, 3);
        expect(p.x).toBeGreaterThanOrEqual(70 - 1e-6);
        // The chip tray is at the bottom centre.
        if (p.y > 400) expect(Math.abs(p.x - 390)).toBeGreaterThan(150);
      });
    }
  });

  it("phone seats never cover each other, from 360 px wide", () => {
    const cases: { seating: PhoneSeating; half: (w: number, n: number) => { x: number; y: number }; bottom: number; max: number }[] = [
      { seating: "bets", half: () => ({ x: 28, y: 30 }), bottom: 232, max: 9 },
      { seating: "amounts", half: () => ({ x: 26, y: 27 }), bottom: 190, max: 9 },
      { seating: "hands", half: (w, n) => ({ x: (n <= 2 ? 54 : n === 3 ? 50 : n === 4 ? 39 : 36) + 2, y: (n <= 2 ? 54 : n === 3 ? 50 : n === 4 ? 39 : 36) * 0.7 + 14 }), bottom: 172, max: 5 },
    ];
    for (const w of [360, 375, 390, 430])
      for (const c of cases)
        for (let n = 2; n <= c.max; n++) {
          const half = c.half(w, n);
          const seats = phoneSeats(c.seating, n, w, half, half.y + 20, c.bottom);
          expect(seats).toHaveLength(n);
          for (let i = 0; i < n; i++) {
            expect(seats[i].x - half.x, `${c.seating} ${n} at ${w}`).toBeGreaterThanOrEqual(0);
            expect(seats[i].x + half.x, `${c.seating} ${n} at ${w}`).toBeLessThanOrEqual(w);
            for (let j = i + 1; j < n; j++) expect(overlap(seats[i], seats[j], half), `${c.seating} ${n} at ${w}: ${i}/${j}`).toBeLessThanOrEqual(4);
          }
        }
  });
});
