import type { CSSProperties } from "react";
import { type Card, isRed, rankLabel, rankValue, SUIT_SYMBOL, type Suit, suitOf } from "@/engine/cards";
import { cn } from "@/lib/utils";
import { SUIT_PATH, type SuitName } from "./Suit";

export type CardSize = "xs" | "sm" | "md" | "lg";

/** Named sizes for lists and explanations; on the table the width is passed in px (`w`). */
const WIDTH: Record<CardSize, string> = {
  xs: "[--w:1.875rem]",
  sm: "[--w:2.375rem] sm:[--w:2.625rem]",
  md: "[--w:3rem] sm:[--w:3.75rem]",
  lg: "[--w:3.625rem] sm:[--w:4.75rem]",
};

const SUIT_NAME: Record<Suit, SuitName> = { s: "spade", h: "heart", d: "diamond", c: "club" };

const widthVar = (w?: number) => (w === undefined ? undefined : ({ "--w": `${w}px` } as CSSProperties));

/** Jumbo-index card as used in card rooms: big rank and suit, two colours (never a four-colour deck). */
export function PlayingCard({
  card,
  size = "md",
  w,
  dim = false,
  highlight = false,
  picked = false,
  className,
  style,
}: {
  card: Card;
  size?: CardSize;
  w?: number;
  dim?: boolean;
  /** Plays in the hand (after grading). */
  highlight?: boolean;
  /** Chosen by the user, not graded yet. */
  picked?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const label = rankLabel(rankValue(card));
  const s = suitOf(card);
  const suit = SUIT_PATH[SUIT_NAME[s]];
  return (
    <div
      role="img"
      aria-label={`${label}${SUIT_SYMBOL[s]}`}
      style={{ ...widthVar(w), ...style }}
      className={cn("card card-face", w === undefined && WIDTH[size], isRed(card) ? "text-pip-red" : "text-pip-black", dim && "card-dim", highlight && "card-lit", picked && "card-picked", className)}
    >
      <span className={cn("card-rank", label === "10" && "card-ten")}>{label}</span>
      <svg viewBox="0 0 100 100" className="card-index" fill="currentColor" aria-hidden="true">
        <path d={suit} />
      </svg>
      <svg viewBox="0 0 100 100" className="card-pip" fill="currentColor" aria-hidden="true">
        <path d={suit} />
      </svg>
    </div>
  );
}

export function CardBack({ size = "md", w, className, style }: { size?: CardSize; w?: number; className?: string; style?: CSSProperties }) {
  return <div aria-hidden="true" style={{ ...widthVar(w), ...style }} className={cn("card card-back", w === undefined && WIDTH[size], className)} />;
}

export function CardRow({
  cards,
  size = "md",
  w,
  highlight,
  dimOthers = false,
  className,
}: {
  cards: Card[];
  size?: CardSize;
  w?: number;
  highlight?: readonly Card[];
  dimOthers?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex", w === undefined ? "gap-1" : "", className)} style={w === undefined ? undefined : { gap: Math.max(2, w * 0.07) }}>
      {cards.map((c) => (
        <PlayingCard key={c} card={c} size={size} w={w} highlight={!!highlight && highlight.includes(c)} dim={dimOthers && !!highlight && !highlight.includes(c)} />
      ))}
    </div>
  );
}
