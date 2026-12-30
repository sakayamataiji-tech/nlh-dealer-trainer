"use client";
import type { ReactNode } from "react";
import { FastForward } from "lucide-react";
import type { PlaybackFrame } from "@/engine/playback";
import { Seat } from "@/components/table/Seat";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import { statsStore, useStats } from "@/lib/statsStore";
import { cn } from "@/lib/utils";

/** While a hand is played back: skip to its end, or play it faster. */
export function PlaybackControls({ skip }: { skip: () => void }) {
  const { t } = useI18n();
  const speed = usePlaybackSpeed();
  return (
    <div className="flex items-center justify-between gap-2">
      <Button size="sm" data-skip onClick={skip}>
        <FastForward className="h-4 w-4" strokeWidth={2.6} /> {t.skip}
      </Button>
      <div className="flex items-center gap-1" role="group" aria-label={t.playbackSpeed}>
        <span className="mr-1 text-[13px] font-bold text-soft">{t.playbackSpeed}</span>
        {([1, 2, 3] as const).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={s === speed}
            onClick={() => statsStore.setPlaybackSpeed(s)}
            className={cn("tabular h-10 w-11 rounded-xl text-sm font-bold transition-colors", s === speed ? "bg-ivory text-ink" : "text-soft hover:text-ivory")}
          >
            {t.times(s)}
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
  const { t } = useI18n();
  const folded = view.folded.includes(id);
  const acting = view.actor === id && !done;
  const word = acting && view.actionType ? t.action[view.actionType] : view.returnedTo === id && !done ? t.returnedWord : null;
  return (
    <Seat
      label={label}
      button={label.startsWith("BTN")}
      cards={folded ? undefined : cards}
      state={state ?? (folded ? "folded" : "in")}
      word={word}
      quietWord={view.actionType === "fold"}
      allIn={view.allIn.includes(id) && !done}
    />
  );
}
