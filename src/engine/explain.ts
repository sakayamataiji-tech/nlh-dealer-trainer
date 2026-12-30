import type { Card } from "./cards";
import type { ShowdownResult } from "./handComparator";
import { boardPlays, HandCategory } from "./handEvaluator";
import type { Pot, SidePotResult } from "./sidePotCalculator";

/**
 * Facts for the explanations after an answer: WHY a hand wins and HOW a pot adds up.
 * Everything is read off the engine's results; the wording lives in src/i18n.
 */

/** The part of a hand that is compared at a given step of the tie-break. */
export type DecidingPart = "pair" | "highPair" | "lowPair" | "trips" | "quads" | "straight" | "card" | "kicker";

/** What each entry of `EvaluatedHand.tiebreak` stands for. */
const TIEBREAK_PARTS: Record<HandCategory, DecidingPart[]> = {
  [HandCategory.HighCard]: ["card", "card", "card", "card", "card"],
  [HandCategory.OnePair]: ["pair", "kicker", "kicker", "kicker"],
  [HandCategory.TwoPair]: ["highPair", "lowPair", "kicker"],
  [HandCategory.ThreeOfAKind]: ["trips", "kicker", "kicker"],
  [HandCategory.Straight]: ["straight"],
  [HandCategory.Flush]: ["card", "card", "card", "card", "card"],
  [HandCategory.FullHouse]: ["trips", "pair"],
  [HandCategory.FourOfAKind]: ["quads", "kicker"],
  [HandCategory.StraightFlush]: ["straight"],
};

export type WinReason =
  /** Split: the five board cards are the best hand for every winner. */
  | { kind: "board" }
  /** Split: the winners' five cards are equally strong. */
  | { kind: "equal" }
  /** A stronger kind of hand than the runner-up's. */
  | { kind: "category"; rival: string; winner: HandCategory; loser: HandCategory }
  /** Same kind of hand; the first difference decides. `nth` of `of` parts of that name (e.g. 2nd kicker of 3). */
  | { kind: "rank"; rival: string; category: HandCategory; part: DecidingPart; nth: number; of: number; win: number; lose: number };

/** Why the winner beats the strongest losing hand (or why the pot is split). */
export function winReason(result: ShowdownResult, holeOf: (id: string) => readonly Card[]): WinReason {
  const winners = result.entries.filter((e) => e.rank === 1);
  if (result.isSplit) return winners.every((e) => boardPlays(holeOf(e.id), e.hand)) ? { kind: "board" } : { kind: "equal" };
  const w = winners[0].hand;
  const rival = result.entries.find((e) => e.rank === 2);
  if (!rival) throw new Error("A showdown needs at least two players");
  const l = rival.hand;
  if (w.category !== l.category) return { kind: "category", rival: rival.id, winner: w.category, loser: l.category };
  const parts = TIEBREAK_PARTS[w.category];
  const i = w.tiebreak.findIndex((r, k) => r !== l.tiebreak[k]);
  const part = parts[i];
  return {
    kind: "rank",
    rival: rival.id,
    category: w.category,
    part,
    nth: parts.slice(0, i + 1).filter((p) => p === part).length,
    of: parts.filter((p) => p === part).length,
    win: w.tiebreak[i],
    lose: l.tiebreak[i],
  };
}

/** How one pot adds up: `(level − below) × players`, plus what folded players left in it. */
export interface PotStep {
  pot: Pot;
  /** Total bet of the shortest player in this pot, and of the pot before (0 for the main pot). */
  level: number;
  below: number;
  /** Players who put the full `level − below` into this pot. */
  players: number;
  /** Folded players who put in another amount (they stopped betting earlier). */
  others: { playerId: string; amount: number }[];
}

export function explainPots(result: SidePotResult): PotStep[] {
  let below = 0;
  return result.pots.map((pot) => {
    // Everyone who can win a pot has paid the same into it.
    const each = pot.eligible.length ? (pot.contributors[pot.eligible[0]] ?? 0) : 0;
    const paid = Object.entries(pot.contributors);
    const step: PotStep = {
      pot,
      level: below + each,
      below,
      players: paid.filter(([, v]) => v === each).length,
      others: paid.filter(([, v]) => v !== each).map(([playerId, amount]) => ({ playerId, amount })),
    };
    below += each;
    return step;
  });
}
