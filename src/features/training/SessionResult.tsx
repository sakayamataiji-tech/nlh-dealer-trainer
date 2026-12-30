"use client";
import Link from "next/link";
import { House, RotateCcw } from "lucide-react";
import type { SuitName } from "@/components/Suit";
import { TableLight, type LightState } from "@/components/table/TableLight";
import { TableTop } from "@/components/table/TableTop";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import { PHONE, useBox, useMedia } from "@/lib/useBox";
import { cn, formatPercent, formatSeconds } from "@/lib/utils";
import type { AnswerRecord, SessionSummary } from "@/stats/types";

/** End of a session: the light around the table shows the accuracy, the bars every answer's time. */
export function SessionResult({ summary, records, suit, onRetry }: { summary: SessionSummary; records: AnswerRecord[]; suit: SuitName | null; onRetry: () => void }) {
  const { t } = useI18n();
  const [ref, { w, h }] = useBox<HTMLDivElement>();
  const phone = useMedia(PHONE);
  const acc = summary.total ? summary.correct / summary.total : null;
  const rail = phone ? 14 : Math.round(Math.min(26, Math.max(18, w * 0.032)));
  const shape = phone ? "arch" : "stadium";
  const light: LightState = { id: "result", lap: null, verdict: (acc ?? 0) >= 0.8 ? "good" : null, gauge: acc ?? 0 };
  const slowest = Math.max(1, ...records.map((r) => r.timeMs));

  return (
    <div data-cloth={suit ?? "room"} className="mx-auto flex min-h-dvh w-full max-w-[1480px] flex-col pt-2 lg:pt-16">
      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_25rem] lg:items-center lg:gap-7 lg:px-6 lg:pb-10 xl:grid-cols-[minmax(0,1fr)_27rem]">
        <div className="sm:px-5 sm:pb-5 lg:px-0 lg:pb-0">
          <div ref={ref} className="relative h-64 w-full sm:h-auto sm:aspect-[1.5]">
            <TableTop shape={shape} w={w} h={h} rail={rail} print={suit} quarters={suit ? undefined : ["spade", "heart", "diamond", "club"]} />
            <TableLight shape={shape} w={w} h={h} rail={rail} light={light} />
            <div className="absolute inset-0 flex animate-rise flex-col items-center justify-center pt-6 text-center sm:pt-0">
              <div className="tabular text-[5.5rem] font-black leading-[0.85] font-stretch-expanded sm:text-[8.5rem]">{formatPercent(acc)}</div>
              <div className="tabular mt-4 text-lg font-extrabold sm:text-2xl">{t.resultCount(summary.correct, summary.total)}</div>
            </div>
          </div>
        </div>

        <div className="well relative z-10 flex flex-1 flex-col gap-6 rounded-t-[26px] px-4 pb-8 pt-5 shadow-[0_-14px_30px_rgb(0_0_0/0.4)] sm:px-6 lg:flex-none lg:rounded-[26px] lg:p-6 lg:shadow-none">
          {records.length > 0 && (
            <figure>
              <figcaption className="mb-2 text-[13px] font-bold text-soft">{t.timePerQuestion}</figcaption>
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
                  <span className="text-sm text-soft">{unit}</span>
                </dd>
              </div>
            ))}
          </dl>
          {summary.weakestSkill && (
            <p className="text-[15px]">
              <span className="block text-[13px] font-bold text-soft">{t.weakestSkill}</span>
              <span className="font-extrabold">{summary.weakestSkill}</span>
            </p>
          )}
          <div className="mt-auto grid grid-cols-[1fr_auto] gap-2 lg:mt-0">
            <Button size="lg" variant="primary" onClick={onRetry} autoFocus>
              <RotateCcw className="h-5 w-5" strokeWidth={3} /> RETRY
            </Button>
            <Link href="/" className="key flex h-14 items-center justify-center gap-2 rounded-2xl px-6 font-bold" aria-label="Home">
              <House className="h-5 w-5" strokeWidth={2.6} /> HOME
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
