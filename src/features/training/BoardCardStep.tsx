"use client";
import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Check, X } from "lucide-react";
import type { Card } from "@/engine/cards";
import { PlayingCard } from "@/components/PlayingCard";
import { useTableSizes } from "@/components/PokerTable";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/panel";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { Question } from "./ModeLayout";

/**
 * Shared "push up the board cards that play" step (hand reading and winner).
 * Keys while active: 1–5 toggle board cards, Enter answers, Esc / Backspace goes back.
 */
export function useBoardCardStep(board: readonly Card[], active: boolean, onSubmit: (cards: Card[]) => void, onBack: () => void) {
  const [raised, setRaised] = useState<Card[]>([]);
  const toggle = useCallback((c: Card) => setRaised((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c])), []);
  const canSubmit = raised.length >= 3 && raised.length <= 5;
  const submit = useCallback(() => {
    if (raised.length >= 3 && raised.length <= 5) onSubmit(board.filter((c) => raised.includes(c)));
  }, [raised, board, onSubmit]);
  const back = useCallback(() => {
    setRaised([]);
    onBack();
  }, [onBack]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= board.length) {
        e.preventDefault();
        toggle(board[n - 1]);
      } else if (e.key === "Enter") {
        e.preventDefault();
        submit();
      } else if (e.key === "Escape" || e.key === "Backspace") {
        e.preventDefault();
        back();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, board, toggle, submit, back]);

  return { raised, toggle, canSubmit, submit, back };
}

/**
 * The board, dealt from the dealer's seat; cards are tappable (and rise when selected) while
 * `interactive`. `faded` (after the answer) lights the raised cards and shades the others.
 */
export function BoardCards({
  board,
  raised,
  interactive,
  onToggle,
  faded = false,
}: {
  board: readonly Card[];
  raised: readonly Card[];
  interactive: boolean;
  onToggle?: (c: Card) => void;
  faded?: boolean;
}) {
  const { t } = useI18n();
  const { board: w } = useTableSizes();
  const lift = Math.round(w * 0.24);
  return (
    <div className="flex" style={{ gap: Math.max(3, w * 0.07), minHeight: w * 1.4 }}>
      {board.map((c, i) => {
        const up = raised.includes(c);
        const card = <PlayingCard card={c} w={w} highlight={up && faded} picked={up && !faded} dim={faded && !up} />;
        const style = { "--dx": `${(2 - i) * w}px`, "--dy": `${w * 1.6}px`, "--dr": `${(i - 2) * 7}deg`, animationDelay: `${(i < 3 ? i : 0) * 45}ms` } as CSSProperties;
        const move = { transform: up ? `translateY(-${lift}px)` : undefined, transition: "transform 180ms cubic-bezier(0.2, 0.9, 0.3, 1.2)" };
        return (
          <div key={c} className="animate-deal" style={style}>
            {interactive ? (
              <button
                type="button"
                data-board-card={i + 1}
                onClick={() => onToggle?.(c)}
                className="group relative block rounded-lg transition-transform hover:brightness-105 active:scale-95"
                style={move}
                aria-pressed={up}
                aria-label={t.boardCard(i + 1)}
              >
                {card}
                <span className="absolute -bottom-6 left-1/2 hidden -translate-x-1/2 text-[13px] font-bold text-soft lg:block">{i + 1}</span>
              </button>
            ) : (
              <div style={move}>{card}</div>
            )}
          </div>
        );
      })}
      {/* Printed places for the cards to come, so the board never shifts when one is dealt. */}
      {Array.from({ length: Math.max(0, 5 - board.length) }, (_, i) => (
        <div key={`slot${i}`} aria-hidden="true" className="flex-none border border-ivory/20" style={{ width: w, aspectRatio: "5 / 7", borderRadius: w * 0.1 }} />
      ))}
    </div>
  );
}

/** The question about the board cards, and the button that answers. */
export function CardStepPanel({ title, count, canSubmit, onSubmit }: { title: ReactNode; count: number; canSubmit: boolean; onSubmit: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex animate-rise flex-col gap-3">
      <Question sub={t.cardsQSub}>{title}</Question>
      <Button variant="primary" size="lg" className="w-full" data-enter disabled={!canSubmit} onClick={onSubmit}>
        {canSubmit ? t.cardsConfirm(count) : t.cardsNeed} {canSubmit && <Kbd className="bg-ink/8 text-ink/70">Enter</Kbd>}
      </Button>
      <div className="hidden text-[13px] text-soft lg:block">{t.cardsKeys}</div>
    </div>
  );
}

export function Mark({ ok, className }: { ok: boolean; className?: string }) {
  const { t } = useI18n();
  const Icon = ok ? Check : X;
  return (
    <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-ink", ok ? "bg-good" : "bg-bad", className)}>
      <Icon className="h-3.5 w-3.5" strokeWidth={4} aria-label={ok ? t.correct : t.incorrect} />
    </span>
  );
}
