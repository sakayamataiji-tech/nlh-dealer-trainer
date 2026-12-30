import { rankLabel, SUIT_SYMBOL, suitOf } from "@/engine/cards";
import type { WinReason } from "@/engine/explain";
import { CATEGORY_LABEL, HandCategory, type EvaluatedHand } from "@/engine/handEvaluator";

/** Names of the hands in Japanese, as players and dealers in Japan say them. */
export const HAND_JA: Record<HandCategory, string> = {
  [HandCategory.HighCard]: "ハイカード",
  [HandCategory.OnePair]: "ワンペア",
  [HandCategory.TwoPair]: "ツーペア",
  [HandCategory.ThreeOfAKind]: "スリーカード",
  [HandCategory.Straight]: "ストレート",
  [HandCategory.Flush]: "フラッシュ",
  [HandCategory.FullHouse]: "フルハウス",
  [HandCategory.FourOfAKind]: "フォーカード",
  [HandCategory.StraightFlush]: "ストレートフラッシュ",
};
export const HAND_EN = CATEGORY_LABEL;
export const ROYAL_JA = "ロイヤルフラッシュ";

const list = (ranks: number[]) => ranks.map(rankLabel).join("・");
/** "6〜10", and "A〜5" for the lowest straight. */
const run = (high: number) => `${high === 5 ? "A" : rankLabel(high - 4)}〜${rankLabel(high)}`;

/** The hand in words, e.g. "Jのワンペア、キッカー A・K・10". */
export function describeHandJa(h: EvaluatedHand): string {
  const [a, b, ...rest] = h.tiebreak;
  switch (h.category) {
    case HandCategory.HighCard:
      return `役なし（${list(h.tiebreak)}）`;
    case HandCategory.OnePair:
      return `${rankLabel(a)}のワンペア、キッカー ${list([b, ...rest])}`;
    case HandCategory.TwoPair:
      return `${rankLabel(a)}と${rankLabel(b)}のツーペア、キッカー ${list(rest)}`;
    case HandCategory.ThreeOfAKind:
      return `${rankLabel(a)}のスリーカード、キッカー ${list([b, ...rest])}`;
    case HandCategory.Straight:
      return `${run(a)}のストレート`;
    case HandCategory.Flush:
      return `${SUIT_SYMBOL[suitOf(h.bestFive[0])]}のフラッシュ（${list(h.tiebreak)}）`;
    case HandCategory.FullHouse:
      return `${rankLabel(a)}が3枚と${rankLabel(b)}が2枚のフルハウス`;
    case HandCategory.FourOfAKind:
      return `${rankLabel(a)}のフォーカード、キッカー ${rankLabel(b)}`;
    case HandCategory.StraightFlush:
      return h.isRoyal ? `${ROYAL_JA}（10〜A）` : `${run(a)}のストレートフラッシュ`;
  }
}

/** Why the hand won, in one or two short sentences. `rival` is the best losing seat. */
export function winReasonJa(r: WinReason, rival: string): string {
  switch (r.kind) {
    case "board":
      return "ボードの5枚が、全員にとっていちばん強い手です。だから引き分け。";
    case "equal":
      return "5枚の強さがまったく同じです。だから引き分け。";
    case "category":
      return `${HAND_JA[r.winner]}は${HAND_JA[r.loser]}より強い。`;
    case "rank":
      return `${rival}も同じ${HAND_JA[r.category]}。${partJa(r)}が ${rankLabel(r.win)} > ${rankLabel(r.lose)} で勝ち。`;
  }
}

function partJa({ part, nth, of }: Extract<WinReason, { kind: "rank" }>): string {
  switch (part) {
    case "pair":
      return "ペアの数字";
    case "highPair":
      return "大きいほうのペア";
    case "lowPair":
      return "小さいほうのペア";
    case "trips":
      return "3枚そろった数字";
    case "quads":
      return "4枚そろった数字";
    case "straight":
      return "いちばん上の数字";
    case "card":
      return nth === 1 ? "いちばん大きいカード" : `${nth}番目に大きいカード`;
    case "kicker":
      return of === 1 ? "キッカー" : `${nth}枚目のキッカー`;
  }
}

const ORDINAL = ["", "1st", "2nd", "3rd", "4th", "5th"];

export function winReasonEn(r: WinReason, rival: string): string {
  switch (r.kind) {
    case "board":
      return "The five board cards are the best hand for everyone, so the pot is split.";
    case "equal":
      return "The best five cards are exactly equal, so the pot is split.";
    case "category":
      return `${HAND_EN[r.winner]} beats ${HAND_EN[r.loser]}.`;
    case "rank":
      return `${rival} also has ${HAND_EN[r.category]}. The ${partEn(r)} decides: ${rankLabel(r.win)} > ${rankLabel(r.lose)}.`;
  }
}

function partEn({ part, nth, of }: Extract<WinReason, { kind: "rank" }>): string {
  switch (part) {
    case "pair":
      return "pair";
    case "highPair":
      return "higher pair";
    case "lowPair":
      return "lower pair";
    case "trips":
      return "three of a kind";
    case "quads":
      return "four of a kind";
    case "straight":
      return "top card";
    case "card":
      return nth === 1 ? "highest card" : `${ORDINAL[nth]} highest card`;
    case "kicker":
      return of === 1 ? "kicker" : `${ORDINAL[nth]} kicker`;
  }
}
