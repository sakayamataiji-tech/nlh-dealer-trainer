"use client";
import type { ReactNode } from "react";
import { FastForward, RotateCcw } from "lucide-react";
import type { ActionType, Street } from "@/engine/actions";
import type { PlaybackFrame } from "@/engine/playback";
import { Seat } from "@/components/table/Seat";
import { Button } from "@/components/ui/button";
import { statsStore, useStats } from "@/lib/statsStore";
import { cn } from "@/lib/utils";

export const STREET_LABEL: Record<Street, string> = { preflop: "PREFLOP", flop: "FLOP", turn: "TURN", river: "RIVER" };
const ACTION_WORD: Partial<Record<ActionType, string>> = { fold: "FOLD", check: "CHECK", call: "CALL", bet: "BET", raise: "RAISE", allin: "ALL-IN" };

/** SKIP / REPLAY and 1–3x speed for hand playback. */
export function ReplayControls({ done, skip, replay }: { done: boolean; skip: () => void; replay: () => void }) {
  const speed = useStats()?.settings.playbackSpeed ?? 1;
  return (
    <div className="flex items-center justify-between gap-2">
      <Button size="sm" onClick={done ? replay : skip}>
        {done ? <RotateCcw className="h-4 w-4" strokeWidth={2.6} /> : <FastForward className="h-4 w-4" strokeWidth={2.6} />}
        {done ? "REPLAY" : "SKIP"}
      </Button>
      <div className="flex gap-1" role="group" aria-label="Speed">
        {([1, 2, 3] as const).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={s === speed}
            onClick={() => statsStore.setPlaybackSpeed(s)}
            className={cn("tabular h-10 w-11 rounded-xl text-sm font-bold transition-colors", s === speed ? "bg-ivory text-ink" : "text-soft hover:text-ivory")}
          >
            {s}x
          </button>
        ))}
      </div>
    </div>
  );
}

export function usePlaybackSpeed(): number {
  return useStats()?.settings.playbackSpeed ?? 1;
}

/** One seat during playback: position, cards (backs / face-up / none when folded), current action. */
export function PlaybackSeat({
  id,
  label,
  view,
  done,
  cards,
  state,
}: {
  id: string;
  label: string;
  view: PlaybackFrame;
  done: boolean;
  cards: ReactNode;
  /** Overrides the playback state (winner picked / revealed). */
  state?: "picked" | "won";
}) {
  const folded = view.folded.includes(id);
  const acting = view.actor === id && !done;
  const word = acting && view.actionType ? (ACTION_WORD[view.actionType] ?? null) : view.returnedTo === id && !done ? "RETURN" : null;
  return (
    <Seat
      label={label}
      button={label.startsWith("BTN")}
      cards={folded ? undefined : cards}
      state={state ?? (folded ? "folded" : "in")}
      word={word}
      allIn={view.allIn.includes(id) && !done}
    />
  );
}
