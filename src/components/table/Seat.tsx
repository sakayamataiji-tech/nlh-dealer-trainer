"use client";
import type { ReactNode } from "react";
import { CardBack } from "@/components/PlayingCard";
import { useTableSizes } from "@/components/PokerTable";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";

export type SeatState = "in" | "acting" | "folded" | "picked" | "won";

/**
 * A player at the rail: cards and a name plate. While the player acts, the plate turns ivory
 * and shows the action under the position.
 */
export function Seat({
  label,
  sub,
  cards,
  state = "in",
  word,
  quietWord = false,
  allIn = false,
  button = false,
  amount,
  dense = false,
}: {
  label: ReactNode;
  /** Small text after the label (e.g. the position next to a player's name). */
  sub?: ReactNode;
  cards?: ReactNode;
  state?: SeatState;
  /** Action being made right now: fold, call, raise … */
  word?: string | null;
  /** The action takes the player out of the hand. */
  quietWord?: boolean;
  allIn?: boolean;
  /** This player has the dealer button. */
  button?: boolean;
  /** Phones: the bet right under the plate instead of out on the cloth. */
  amount?: string;
  /** Eight or nine seats on a phone: a size smaller, so that stacked seats stay apart. */
  dense?: boolean;
}) {
  const { t } = useI18n();
  return (
    <div className="relative flex flex-col items-center">
      {cards}
      <div
        className={cn(
          "relative flex h-6 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-[13px] font-bold leading-none transition-colors duration-200 short:h-[21px] short:text-xs sm:h-[26px] sm:px-3 sm:font-stretch-semi-expanded lg:h-8 lg:px-4 lg:text-base",
          cards && "mt-1",
          dense && "h-[21px] text-xs",
          state === "folded" ? "bg-ink/50 text-ivory/60" : "bg-ink/85 text-ivory shadow-[0_2px_5px_rgb(0_0_0/0.4)]",
          state === "picked" && "bg-ivory text-ink",
          state === "won" && "bg-good text-ink",
        )}
      >
        {label}
        {sub && <span className={cn("text-xs font-semibold lg:text-[13px]", state === "picked" || state === "won" ? "text-ink/70" : state === "folded" ? "text-ivory/55" : "text-soft")}>{sub}</span>}
        {button && <DealerPuck className="absolute -left-2.5 -top-2 h-[19px] w-[19px] lg:-left-3 lg:h-[23px] lg:w-[23px]" />}
        {word && (
          <span className="absolute -bottom-1 left-[calc(50%+var(--nudge,0px))] z-10 flex min-w-16 -translate-x-1/2 animate-pop flex-col items-center whitespace-nowrap rounded-xl bg-ivory px-2.5 pb-1.5 pt-1 text-ink shadow-[0_0_0_4px_rgb(247_242_231/0.22),0_6px_14px_rgb(0_0_0/0.5)]">
            <span className="text-[11px] font-bold leading-tight text-ink/70">{label}</span>
            <span className={cn("font-heading text-[15px] font-black leading-none lg:text-[17px]", quietWord && "text-ink/55")}>{word}</span>
          </span>
        )}
      </div>
      {amount && (
        <span className={cn("tabular mt-0.5 text-base font-extrabold leading-none short:mt-px short:text-sm short:leading-none [text-shadow:0_1px_3px_rgb(0_0_0/0.6)]", dense && "mt-px text-sm leading-none", state === "folded" && "opacity-55")}>{amount}</span>
      )}
      {allIn && !word && (
        <span
          className={cn(
            "mt-0.5 whitespace-nowrap rounded-[5px] bg-ivory px-1.5 py-[2px] text-[11px] font-black leading-none text-ink shadow-[0_1px_3px_rgb(0_0_0/0.5)] short:mt-px short:py-px short:text-[10px] sm:mt-[3px] sm:py-[3px] lg:px-2 lg:text-[13px]",
            // On the smallest phones there is no room at all; the amounts do not depend on it.
            dense && "mt-px py-px text-[10px] short:hidden",
          )}
        >
          {t.action.allin}
        </span>
      )}
    </div>
  );
}

/** The white button that marks the dealer position. */
export function DealerPuck({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center justify-center rounded-full bg-ivory text-[11px] font-black text-ink shadow-[0_1px_3px_rgb(0_0_0/0.7),inset_0_0_0_1px_rgb(0_0_0/0.12)] lg:text-[13px]", className)} aria-hidden="true">
      D
    </span>
  );
}

/** Two face-down cards, held a little apart. */
export function FaceDown() {
  const { back: w } = useTableSizes();
  if (!w) return null;
  return (
    <div className="flex -space-x-[7px] lg:-space-x-2">
      <CardBack w={w} className="-rotate-6" />
      <CardBack w={w} className="translate-y-px rotate-6" />
    </div>
  );
}
