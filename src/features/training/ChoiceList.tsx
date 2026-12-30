"use client";
import { useEffect } from "react";
import { Kbd } from "@/components/ui/panel";
import { cn } from "@/lib/utils";

export interface Choice {
  key: string;
  label: string;
  /** Second word in small type (e.g. the dealer's term for a split). */
  sub?: string;
  /** Keyboard shortcut; defaults to its 1-based position (1–9). */
  hotkey?: string;
}

/** Answer buttons; digit keys answer immediately (choice modes only). One press is the answer. */
export function ChoiceList({
  choices,
  onPick,
  columns = 2,
  big = false,
}: {
  choices: Choice[];
  onPick: (key: string) => void;
  /** "names": the nine hands, three by three on phones and tablets held upright. */
  columns?: 2 | 3 | "names";
  /** Short labels (seat names) in larger type. */
  big?: boolean;
}) {
  const keyOf = (c: Choice, i: number) => c.hotkey ?? String(i + 1);
  useEffect(() => {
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
  }, [choices, onPick]);

  const names = columns === "names";
  return (
    <div className={cn("grid gap-1.5 sm:gap-2", columns === 2 ? "grid-cols-2" : "grid-cols-3", names && "lg:grid-cols-2")}>
      {choices.map((c, i) => (
        <button
          key={c.key}
          type="button"
          data-choice={c.key}
          onClick={() => onPick(c.key)}
          className={cn(
            "key group flex min-h-[52px] items-center gap-2.5 rounded-xl px-3.5 py-1.5 text-left font-bold leading-tight short:min-h-[44px] short:py-1 lg:min-h-[52px]",
            big ? "text-lg font-extrabold font-stretch-semi-expanded" : "text-[15px] lg:text-base",
            // Three to a row on a phone: centred, and long names break between their two words.
            names && "justify-center px-1.5 text-center text-sm sm:text-base lg:justify-start lg:px-3.5 lg:text-left",
          )}
        >
          <Kbd className={cn("shrink-0", names && "md:hidden lg:inline-block")}>{keyOf(c, i)}</Kbd>
          <span className="min-w-0 break-keep">
            {c.label}
            {c.sub && <span className="block text-xs font-bold text-soft">{c.sub}</span>}
          </span>
        </button>
      ))}
    </div>
  );
}
