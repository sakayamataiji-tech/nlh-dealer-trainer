import { describe, expect, it } from "vitest";
import type { Card } from "@/engine/cards";
import { explainPots, winReason } from "@/engine/explain";
import { resolveShowdown } from "@/engine/handComparator";
import { HandCategory } from "@/engine/handEvaluator";
import { generateSidePotScenario, generateWinnerScenario } from "@/engine/scenarioGenerator";
import { LEVELS } from "@/engine/scenarioTypes";
import { buildPots } from "@/engine/sidePotCalculator";
import { seededRng } from "@/engine/shuffle";
import { c } from "./helpers";

function reason(board: string, hands: Record<string, string>) {
  const players = Object.entries(hands).map(([id, h]) => ({ id, hole: c(h) }));
  const holes: Record<string, Card[]> = Object.fromEntries(players.map((p) => [p.id, p.hole]));
  return winReason(resolveShowdown(c(board), players), (id) => holes[id]);
}

describe("winReason", () => {
  it("names the better kind of hand", () => {
    expect(reason("Kh 8d 2c 5s 9h", { A: "Ks 8s", B: "Ac Ad" })).toEqual({ kind: "category", rival: "B", winner: HandCategory.TwoPair, loser: HandCategory.OnePair });
  });

  it("finds the kicker that decides", () => {
    // Both hold a pair of jacks with an ace: the second kicker decides (K > 10).
    expect(reason("Tc Jh Jd 6s 8c", { SB: "Kh As", BB: "Ad 4s" })).toEqual({
      kind: "rank",
      rival: "BB",
      category: HandCategory.OnePair,
      part: "kicker",
      nth: 2,
      of: 3,
      win: 13,
      lose: 10,
    });
  });

  it("tells the upper from the lower pair", () => {
    expect(reason("Ah 9d 4c 2s 7h", { A: "As 9s", B: "Ad 7d" })).toMatchObject({ kind: "rank", part: "lowPair", nth: 1, of: 1, win: 9, lose: 7 });
    expect(reason("Kh Qd 4c 4s 7h", { A: "Ks 2d", B: "Qs Jd" })).toMatchObject({ kind: "rank", part: "highPair", win: 13, lose: 12 });
  });

  it("compares straights, flushes and full houses by the right card", () => {
    expect(reason("9h 8d 7c 2s 2h", { A: "Js Ts", B: "Td 6d" })).toMatchObject({ category: HandCategory.Straight, part: "straight", win: 11, lose: 10 });
    expect(reason("Kh 9h 4h 2s 7d", { A: "Ah 3h", B: "Qh Jh" })).toMatchObject({ category: HandCategory.Flush, part: "card", nth: 1, of: 5, win: 14, lose: 13 });
    // Same ace, same king: the third card of the flush decides.
    expect(reason("Ah Kh 4h 2s 7d", { A: "Qh 3h", B: "Jh Th" })).toMatchObject({ part: "card", nth: 3, win: 12, lose: 11 });
    expect(reason("Kh Kd 9c 9s 2d", { A: "Ks 3d", B: "9h As" })).toMatchObject({ category: HandCategory.FullHouse, part: "trips", win: 13, lose: 9 });
  });

  it("explains splits", () => {
    expect(reason("Ah Kd Qc Js Td", { A: "2c 3d", B: "4c 5d" })).toEqual({ kind: "board" });
    expect(reason("Ah Kd 8c 8s 3d", { A: "As 2c", B: "Ad 4c" })).toEqual({ kind: "equal" });
  });

  it("compares with the best losing hand in multiway pots", () => {
    expect(reason("Kh 8d 5c 3s 2h", { A: "Ks Qs", B: "9d 9c", C: "Kd Js" })).toMatchObject({ kind: "rank", rival: "C", part: "kicker", win: 12, lose: 11 });
  });

  it("always agrees with the result on random hands", () => {
    const rng = seededRng(11);
    for (const level of LEVELS)
      for (let i = 0; i < 25; i++) {
        const s = generateWinnerScenario(level, { rng });
        const r = winReason(s.result, (id) => s.players.find((p) => p.id === id)!.hole);
        expect(["board", "equal"].includes(r.kind)).toBe(s.result.isSplit);
        if (r.kind === "rank") expect(r.win).toBeGreaterThan(r.lose);
        if (r.kind === "category") expect(r.winner).toBeGreaterThan(r.loser);
        if (r.kind === "rank" || r.kind === "category") expect(s.result.entries.find((e) => e.id === r.rival)!.rank).toBe(2);
      }
  });
});

describe("explainPots", () => {
  it("cuts the pots at every all-in", () => {
    const r = buildPots([
      { playerId: "A", amount: 9000, folded: false },
      { playerId: "B", amount: 28000, folded: false },
      { playerId: "D", amount: 8000, folded: false },
      { playerId: "G", amount: 4000, folded: false },
      { playerId: "H", amount: 10000, folded: false },
    ]);
    expect(explainPots(r).map(({ level, below, players, others, pot }) => [level, below, players, others.length, pot.amount])).toEqual([
      [4000, 0, 5, 0, 20000],
      [8000, 4000, 4, 0, 16000],
      [9000, 8000, 3, 0, 3000],
      [10000, 9000, 2, 0, 2000],
    ]);
  });

  it("lists the chips of folded players on their own", () => {
    const r = buildPots([
      { playerId: "A", amount: 1000, folded: false },
      { playerId: "B", amount: 3000, folded: false },
      { playerId: "C", amount: 3000, folded: false },
      { playerId: "D", amount: 400, folded: true },
    ]);
    expect(explainPots(r)).toMatchObject([
      { level: 1000, below: 0, players: 3, others: [{ playerId: "D", amount: 400 }] },
      { level: 3000, below: 1000, players: 2, others: [] },
    ]);
  });

  it("adds up on random hands", () => {
    const rng = seededRng(5);
    for (const level of LEVELS)
      for (const ante of ["none", "bb", "all"] as const)
        for (let i = 0; i < 12; i++) {
          const s = generateSidePotScenario(level, { rng, ante });
          for (const p of explainPots(s.pots)) expect((p.level - p.below) * p.players + p.others.reduce((a, o) => a + o.amount, 0) + p.pot.deadMoney).toBe(p.pot.amount);
        }
  }, 60_000);
});
