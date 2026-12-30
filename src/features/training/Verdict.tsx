"use client";
import { useEffect } from "react";
import { ArrowRight, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/panel";
import { useI18n } from "@/i18n";
import { cn, formatSeconds } from "@/lib/utils";
import type { AnsweredState } from "./types";

/** Right or wrong, how fast, and the way on. */
export function Verdict({ answered, onNext, nextLabel }: { answered: AnsweredState; onNext: () => void; nextLabel: string }) {
  const { t } = useI18n();
  const ok = answered.grade.correct;
  const s = answered.score;
  // The verdict sits right under the table: bring both back into view if the keypad was scrolled to.
  useEffect(() => {
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);
  const Icon = ok ? Check : X;
  const fast = answered.speed === "fast";
  const note = ok ? (fast || s.streak > 1 ? t.bonusNote(fast, s.streak) : null) : answered.lostStreak > 1 ? t.streakLost(answered.lostStreak) : null;
  return (
    <div className="flex flex-col gap-3">
      <div role="status" data-verdict={ok ? "good" : "bad"} className={cn("flex animate-pop items-center gap-3 rounded-2xl px-4 py-3 text-ink", ok ? "bg-good" : "bg-bad")}>
        <Icon className="h-9 w-9 shrink-0" strokeWidth={4} />
        <div className="min-w-0 flex-1 font-heading text-[1.75rem] font-black leading-none font-stretch-expanded">{ok ? t.correct : t.incorrect}</div>
        <div className="tabular text-right leading-tight">
          <div className="text-lg font-extrabold">
            {formatSeconds(answered.timeMs)}
            <span className="text-sm">{t.sec}</span>
          </div>
          <div className="text-[13px] font-bold">{t.speed[answered.speed]}</div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="tabular w-[6.75rem] shrink-0 leading-tight">
          <div className="text-xl font-extrabold font-stretch-semi-expanded">{t.points(s.total)}</div>
          {note && <div className="mt-0.5 whitespace-pre-line text-xs leading-snug text-soft">{note}</div>}
        </div>
        <Button variant="primary" size="lg" className="flex-1 px-4" data-next onClick={onNext} autoFocus>
          {nextLabel} <ArrowRight className="h-5 w-5 shrink-0" strokeWidth={3} /> <Kbd className="bg-ink/8 text-ink/70">Space</Kbd>
        </Button>
      </div>
    </div>
  );
}
