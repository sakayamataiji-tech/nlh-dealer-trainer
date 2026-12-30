"use client";
import { useEffect } from "react";
import { Kbd } from "@/components/ui/panel";
import { cn } from "@/lib/utils";

export interface Choice {
  key: string;
  label: string;
  /** Keyboard shortcut; defaults to its 1-based position (1–9). */
  hotkey?: string;
}

/** Numbered answer buttons; digit keys answer immediately (choice modes only). */
export function ChoiceList({
  choices,
  onPick,
  answeredKey,
  correctKey,
  pendingKey = null,
  columns = 2,
  big = false,
  compact = false,
}: {
  choices: Choice[];
  onPick: (key: string) => void;
  /** Final answer (reveals right / wrong). */
  answeredKey: string | null;
  correctKey: string | null;
  /** Picked but not yet graded (e.g. waiting for the board-card step): locked, no reveal. */
  pendingKey?: string | null;
  columns?: 1 | 2 | 3;
  /** Short labels (seat names) in larger type. */
  big?: boolean;
  /** Long lists: three columns on small phones. */
  compact?: boolean;
}) {
  const locked = answeredKey !== null || pendingKey !== null;
  const keyOf = (c: Choice, i: number) => c.hotkey ?? String(i + 1);
  useEffect(() => {
    if (locked) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      const idx = choices.findIndex((c, i) => keyOf(c, i) === k || (c.key === "SPLIT" && k === "s"));
      if (idx >= 0) {
        e.preventDefault();
        onPick(choices[idx].key);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choices, onPick, locked]);

  return (
    <div className={cn("grid gap-1.5 lg:gap-2", columns === 3 ? "grid-cols-3" : columns === 2 ? "grid-cols-2" : "grid-cols-1", compact && "short:grid-cols-3")}>
      {choices.map((c, i) => {
        const revealed = answeredKey !== null;
        const isCorrect = revealed && c.key === correctKey;
        const isWrongPick = revealed && c.key === answeredKey && c.key !== correctKey;
        const isPending = !revealed && c.key === pendingKey;
        return (
          <button
            key={c.key}
            type="button"
            data-choice={c.key}
            disabled={locked}
            onClick={() => onPick(c.key)}
            className={cn(
              "key group flex min-h-[46px] items-center gap-2.5 rounded-xl px-3.5 py-1.5 text-left font-bold leading-tight short:min-h-[42px] short:py-1 lg:min-h-[52px]",
              big ? "text-lg font-extrabold font-stretch-semi-expanded" : "text-[15px] lg:text-base",
              compact && "short:px-2.5 short:text-[13px]",
              isPending && "bg-ivory text-ink",
              isCorrect && "bg-good text-ink",
              isWrongPick && "bg-bad text-ink",
              locked && !isCorrect && !isWrongPick && !isPending && "opacity-45",
            )}
          >
            <Kbd className="shrink-0">{keyOf(c, i)}</Kbd>
            <span className="min-w-0">{c.label}</span>
          </button>
        );
      })}
    </div>
  );
}
