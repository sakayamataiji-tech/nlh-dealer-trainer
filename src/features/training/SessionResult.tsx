"use client";
import Link from "next/link";
import { ArrowRight, House, RotateCcw } from "lucide-react";
import type { SuitName } from "@/components/Suit";
import { TableLight, type LightState } from "@/components/table/TableLight";
import { TableTop } from "@/components/table/TableTop";
import { Button } from "@/components/ui/button";
import type { Level } from "@/engine/scenarioTypes";
import { useI18n } from "@/i18n";
import { statsStore, useStats } from "@/lib/statsStore";
import { PHONE, useBox, useMedia } from "@/lib/useBox";
import { cn, formatPercent, formatSeconds } from "@/lib/utils";
import { weakestSkill } from "@/stats/aggregate";
import type { AnswerRecord, SessionSummary } from "@/stats/types";
import type { SessionModeKey } from "./modeMeta";

/** Accuracy that opens the next level, over at least this many answers. */
const PASS = 0.9;
const PASS_ANSWERS = 10;

/**
 * End of a session: the light around the table shows the accuracy, the bars every answer's time,
 * and the first button is what makes sense next (the next level, or once more).
 */
export function SessionResult({ summary, records, suit, onStart }: { summary: SessionSummary; records: AnswerRecord[]; suit: SuitName | null; onStart: () => void }) {
  const { t } = useI18n();
  const stats = useStats();
  const [ref, { w, h }] = useBox<HTMLDivElement>();
  const phone = useMedia(PHONE);
  const acc = summary.total ? summary.correct / summary.total : null;
  const rail = phone ? 14 : Math.round(Math.min(26, Math.max(18, w * 0.032)));
  const shape = phone ? "arch" : "stadium";
  const light: LightState = { id: "result", lap: null, verdict: (acc ?? 0) >= 0.8 ? "good" : null, gauge: acc ?? 0 };
  const slowest = Math.max(1, ...records.map((r) => r.timeMs));

  const modeKey = summary.modeKey as SessionModeKey;
  const mode = modeKey === "quick" || modeKey === "weakness" ? null : modeKey;
  const level = mode && stats ? stats.settings.levels[mode] : null;
  const passed = acc !== null && acc >= PASS && summary.total >= PASS_ANSWERS;
  const nextLevel = passed && mode && level && level < 5 ? ((level + 1) as Level) : null;
  const message =
    acc === null
      ? null
      : passed
        ? nextLevel
          ? t.resultMessage.levelUp
          : mode
            ? t.resultMessage.top
            : t.resultMessage.great
        : acc >= 0.7
          ? mode && level !== 5
            ? t.resultMessage.good
            : t.resultMessage.goodMixed
          : t.resultMessage.again;
  const weakest = weakestSkill(records);

  return (
    <div data-cloth={suit ?? "room"} className="mx-auto flex min-h-dvh w-full max-w-[1480px] flex-col pt-2 lg:pt-16">
      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_25rem] lg:items-center lg:gap-7 lg:px-6 lg:pb-10 xl:grid-cols-[minmax(0,1fr)_27rem]">
        <div className="sm:px-5 sm:pb-5 lg:px-0 lg:pb-0">
          <div ref={ref} className="relative h-64 w-full sm:h-auto sm:aspect-[1.5]">
            <TableTop shape={shape} w={w} h={h} rail={rail} print={suit} quarters={suit ? undefined : ["spade", "heart", "diamond", "club"]} />
            <TableLight shape={shape} w={w} h={h} rail={rail} light={light} />
            <div className="absolute inset-0 flex animate-rise flex-col items-center justify-center px-8 pt-6 text-center sm:pt-0">
              <div className="tabular text-[5.5rem] font-black leading-[0.85] font-stretch-expanded sm:text-[8.5rem]">{formatPercent(acc)}</div>
              <div className="tabular mt-4 font-heading text-lg font-extrabold sm:text-2xl">{t.resultCount(summary.correct, summary.total)}</div>
              {message && <div className="mt-1.5 text-sm font-bold sm:mt-2 sm:text-lg">{message}</div>}
            </div>
          </div>
        </div>

        <div className="well relative z-10 flex flex-1 flex-col gap-6 rounded-t-[26px] px-4 pb-8 pt-5 shadow-[0_-14px_30px_rgb(0_0_0/0.4)] sm:px-6 lg:flex-none lg:rounded-[26px] lg:p-6 lg:shadow-none">
          {records.length > 0 && (
            <figure>
              <figcaption className="mb-2 flex items-center justify-between gap-3 text-[13px] font-bold text-soft">
                {t.timePerQuestion}
                <span className="flex gap-3 text-xs">
                  {(
                    [
                      ["bg-good", t.correct],
                      ["bg-bad", t.incorrect],
                    ] as const
                  ).map(([color, label]) => (
                    <span key={label} className="flex items-center gap-1.5">
                      <span className={cn("h-2.5 w-2.5 rounded-[3px]", color)} />
                      {label}
                    </span>
                  ))}
                </span>
              </figcaption>
              <div className="flex h-24 items-end gap-[3px]">
                {records.slice(-50).map((r) => (
                  <span
                    key={r.id}
                    title={`${formatSeconds(r.timeMs, 1)}${t.sec}`}
                    className={cn("min-w-0 flex-1 rounded-t-[4px]", r.correct ? "bg-good" : "bg-bad")}
                    style={{ height: `${Math.max(6, (r.timeMs / slowest) * 100)}%` }}
                  />
                ))}
              </div>
            </figure>
          )}
          <dl className="grid grid-cols-3 gap-x-4">
            {(
              [
                [t.avgTime, summary.total ? formatSeconds(summary.avgTimeMs, 1) : "—", t.sec],
                [t.bestStreak, String(summary.bestStreak), ""],
                [t.score, summary.score.toLocaleString("en-US"), ""],
              ] as const
            ).map(([k, v, unit]) => (
              <div key={k}>
                <dt className="text-[13px] font-bold text-soft">{k}</dt>
                <dd className="tabular mt-0.5 text-[1.625rem] font-extrabold leading-tight font-stretch-semi-expanded">
                  {v}
                  <span className="ml-0.5 text-sm text-soft">{unit}</span>
                </dd>
              </div>
            ))}
          </dl>
          {weakest && (
            <p className="text-[15px]">
              <span className="block text-[13px] font-bold text-soft">{t.weakestSkill}</span>
              <span className="font-extrabold">{t.skill[weakest]}</span>
            </p>
          )}
          <div className="mt-auto grid grid-cols-2 gap-2 lg:mt-0">
            {nextLevel && mode && (
              <Button
                size="lg"
                variant="primary"
                className="col-span-2"
                autoFocus
                onClick={() => {
                  statsStore.setLevel(mode, nextLevel);
                  onStart();
                }}
              >
                {t.levelUp(nextLevel)} <ArrowRight className="h-5 w-5" strokeWidth={3} />
              </Button>
            )}
            <Button size="lg" variant={nextLevel ? "secondary" : "primary"} onClick={onStart} autoFocus={!nextLevel}>
              <RotateCcw className="h-5 w-5" strokeWidth={3} /> {t.retry}
            </Button>
            <Link href="/" className="key flex h-14 items-center justify-center gap-2 rounded-2xl px-4 text-lg font-bold">
              <House className="h-5 w-5" strokeWidth={2.6} /> {t.home}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
