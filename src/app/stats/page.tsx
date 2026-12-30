"use client";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { ArrowRight, Download, Trash2, Upload } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Suit } from "@/components/Suit";
import { TableLight, type LightState } from "@/components/table/TableLight";
import { TableTop } from "@/components/table/TableTop";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { LEVELS, TRAINING_MODES, type ActiveMode } from "@/engine/scenarioTypes";
import { skillModes } from "@/engine/skills";
import { LevelChip } from "@/features/training/SetupScreen";
import { MODE_SLUG, MODE_SUIT, suitOfMode, type SessionModeKey } from "@/features/training/modeMeta";
import { useI18n } from "@/i18n";
import { statsStore, useStats } from "@/lib/statsStore";
import { useBox } from "@/lib/useBox";
import { cn, formatPercent, formatSeconds } from "@/lib/utils";
import { byLevel, byMode, bySkill, dealerRating, summarize, weaknesses, type RatingDetail, type Summary } from "@/stats/aggregate";
import { parseBackup, serializeBackup } from "@/stats/repository";

export default function StatsPage() {
  const stats = useStats();
  const { t, lang } = useI18n();
  const [confirm, setConfirm] = useState(false);
  if (!stats) return null;
  const rs = stats.records;
  const all = summarize(rs);
  const rating = dealerRating(rs);
  const modes = byMode(rs);
  const levels = byLevel(rs);
  const skills = bySkill(rs).sort((a, b) => (a.summary.accuracy ?? 0) - (b.summary.accuracy ?? 0));
  const weak = weaknesses(rs).slice(0, 4);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 pb-8 sm:px-8">
      <PageHeader title={t.stats} />

      {/* Overall rating on the dealer button, next to the totals. */}
      <section className="mt-3 grid items-center gap-x-10 gap-y-6 sm:mt-6 sm:grid-cols-[auto_1fr]">
        <div className="flex items-center gap-5">
          <div className="puck relative flex h-32 w-32 shrink-0 items-center justify-center sm:h-44 sm:w-44">
            <span className="absolute inset-[6.5%] rounded-full border border-ink/20" />
            <span className="text-7xl font-black leading-none font-stretch-expanded sm:text-8xl">{rating.overall.grade ?? "–"}</span>
          </div>
          <div className="sm:hidden">
            <Overall r={rating.overall} />
          </div>
        </div>
        <div>
          <div className="mb-5 hidden sm:block">
            <Overall r={rating.overall} />
          </div>
          <dl className="grid grid-cols-3 gap-x-4 gap-y-4 sm:grid-cols-6">
            {(
              [
                [t.answers, String(all.total), ""],
                [t.accuracy, formatPercent(all.accuracy), ""],
                [t.avgTime, all.avgTimeMs != null ? formatSeconds(all.avgTimeMs, 1) : "—", all.avgTimeMs != null ? t.sec : ""],
                [t.streak, String(stats.streak.current), ""],
                [t.bestStreak, String(stats.streak.best), ""],
                [t.score, stats.totalScore.toLocaleString("en-US"), ""],
              ] as const
            ).map(([k, v, unit]) => (
              <div key={k} className="min-w-0">
                <dt className="text-[13px] font-bold text-soft">{k}</dt>
                <dd className="tabular text-[1.5rem] font-extrabold leading-tight font-stretch-semi-expanded sm:text-[1.75rem]">
                  {v}
                  <span className="ml-0.5 text-sm text-soft">{unit}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* One small table per training: the light shows the accuracy. */}
      <section className="mt-9 grid grid-cols-2 gap-x-4 gap-y-6 sm:mt-14 lg:grid-cols-4">
        {TRAINING_MODES.map((m) => (
          <ModeTable key={m} mode={m} rating={rating.modes[m]} summary={modes[m]} />
        ))}
      </section>

      <div className="mt-12 grid gap-x-12 gap-y-12 lg:grid-cols-[1.25fr_1fr]">
        <Section title={t.skills}>
          {skills.length === 0 ? (
            <Empty>{t.noData}</Empty>
          ) : (
            <ul className="flex flex-col">
              {skills.map(({ skill, summary }) => {
                const acc = summary.accuracy ?? 0;
                const mode = skillModes(skill).find((m) => (TRAINING_MODES as readonly string[]).includes(m)) ?? "rake";
                return (
                  <li key={skill} className="grid grid-cols-[1.25rem_1fr_auto] items-center gap-x-3 border-t border-hair py-2.5 first:border-t-0 sm:grid-cols-[1.25rem_13rem_1fr_auto]">
                    <Suit suit={MODE_SUIT[mode]} className="h-4 w-4 text-soft" />
                    <span className="min-w-0 truncate text-[15px] font-bold">{t.skill[skill]}</span>
                    <span className="order-4 col-span-2 col-start-2 mt-1.5 h-2 overflow-hidden rounded-full bg-ivory/12 sm:order-none sm:col-span-1 sm:col-start-auto sm:mt-0">
                      <span className={cn("block h-full rounded-full", acc >= 0.9 ? "bg-good" : acc >= 0.75 ? "bg-ivory" : "bg-bad")} style={{ width: `${acc * 100}%` }} />
                    </span>
                    <span className="tabular min-w-20 text-right text-[17px] font-extrabold">
                      {formatPercent(summary.accuracy)} <span className="text-[13px] font-semibold text-soft">{t.questions(summary.total)}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <div className="flex flex-col gap-12">
          <Section title={t.weakTitle}>
            {weak.length === 0 ? (
              <Empty>{t.noWeakness}</Empty>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {weak.map((w) => (
                  <li key={w.kind + w.key} className="flex items-baseline justify-between gap-3 text-[15px]">
                    <span className="font-bold">{w.kind === "mode" ? t.whole(t.modeName[w.key]) : t.skill[w.key]}</span>
                    <span className="tabular font-extrabold text-bad">{formatPercent(w.accuracy)}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/train/weakness/" className="plaque mt-4 flex h-14 items-center justify-center gap-2 rounded-2xl text-lg font-extrabold">
              {t.weaknessCta} <ArrowRight className="h-5 w-5" strokeWidth={3} />
            </Link>
          </Section>

          <Section title={t.byLevel}>
            <ol className="grid grid-cols-5 gap-2">
              {LEVELS.map((l) => (
                <li key={l} className={cn("tabular flex flex-col items-center text-center", levels[l].total === 0 && "opacity-45")}>
                  <LevelChip level={l} className="h-12 w-12" />
                  <span className="mt-2 text-lg font-extrabold leading-none">{formatPercent(levels[l].accuracy)}</span>
                  <span className="mt-1 text-[13px] text-soft">{t.questions(levels[l].total)}</span>
                </li>
              ))}
            </ol>
          </Section>

          <Section title={t.recentSessions}>
            {stats.sessions.length === 0 ? (
              <Empty>{t.noData}</Empty>
            ) : (
              <ul className="tabular flex flex-col">
                {[...stats.sessions]
                  .reverse()
                  .slice(0, 8)
                  .map((s) => {
                    const suit = s.modeKey in MODE_SLUG ? suitOfMode(s.modeKey as SessionModeKey) : null;
                    return (
                      <li key={s.id} className="grid grid-cols-[1.25rem_1fr_auto_4rem] items-baseline gap-x-3 border-t border-hair py-2.5 text-[15px] first:border-t-0">
                        {suit ? <Suit suit={suit} className="h-4 w-4 self-center text-soft" /> : <span />}
                        <span className="min-w-0">
                          <span className="block truncate font-bold">{t.modeName[s.modeKey as keyof typeof t.modeName] ?? s.modeKey}</span>
                          <span className="block text-[13px] text-soft">{new Date(s.endedAt).toLocaleDateString(lang === "ja" ? "ja-JP" : "en-US")}</span>
                        </span>
                        <span className="text-lg font-extrabold">
                          {s.correct}
                          <span className="text-[13px] font-semibold text-soft"> / {s.total}</span>
                        </span>
                        <span className="text-right text-soft">
                          {s.total ? formatSeconds(s.avgTimeMs, 1) : "—"}
                          {t.sec}
                        </span>
                      </li>
                    );
                  })}
              </ul>
            )}
          </Section>
        </div>
      </div>

      <BackupPanel />

      <section className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-soft">
          {t.experienceLabel}: {stats.profile.experience ? t.experience[stats.profile.experience] : t.notSet} · {t.storageNote}
        </p>
        {confirm ? (
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>
              {t.cancel}
            </Button>
            <Button
              size="sm"
              className="bg-bad text-ink hover:bg-bad"
              onClick={() => {
                statsStore.reset();
                setConfirm(false);
              }}
            >
              <Trash2 className="h-4 w-4" strokeWidth={2.4} /> {t.reallyReset}
            </Button>
          </div>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => setConfirm(true)}>
            <Trash2 className="h-4 w-4" strokeWidth={2.4} /> {t.resetData}
          </Button>
        )}
      </section>
      <SiteFooter />
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 font-heading text-xl font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

const Empty = ({ children }: { children: ReactNode }) => <p className="text-[15px] leading-relaxed text-soft">{children}</p>;

function Overall({ r }: { r: RatingDetail }) {
  const { t } = useI18n();
  return (
    <>
      <h2 className="font-heading text-xl font-extrabold sm:text-2xl">{t.overallRating}</h2>
      <p className="mt-1 max-w-md text-[13px] leading-snug text-soft">{r.grade ? t.ratingNote(200) : t.gradePending(Math.max(0, 5 - r.answers))}</p>
    </>
  );
}

function ModeTable({ mode, rating, summary }: { mode: ActiveMode; rating: RatingDetail; summary: Summary }) {
  const { t } = useI18n();
  const [ref, { w, h }] = useBox<HTMLDivElement>();
  const rail = Math.max(9, w * 0.05);
  const light: LightState = { id: mode, lap: null, verdict: null, gauge: summary.accuracy ?? 0 };
  return (
    <Link href={`/train/${MODE_SLUG[mode]}/`} data-cloth={MODE_SUIT[mode]} className="group block rounded-3xl">
      <div ref={ref} className="relative aspect-[1.6] w-full transition-transform duration-300 group-hover:-translate-y-1">
        <TableTop shape="stadium" w={w} h={h} rail={rail} print={MODE_SUIT[mode]} />
        <TableLight shape="stadium" w={w} h={h} rail={rail} light={light} />
        <div className="absolute inset-0 flex items-center justify-center text-5xl font-black font-stretch-expanded [text-shadow:0_2px_6px_rgb(0_0_0/0.4)] sm:text-6xl">{rating.grade ?? "–"}</div>
      </div>
      <h3 className="mt-3 text-center font-heading text-[17px] font-extrabold leading-tight font-stretch-expanded sm:text-xl">{t.modeName[mode]}</h3>
      <p className="tabular mt-1 text-center text-[13px] text-soft sm:text-[15px]">
        {summary.total === 0
          ? t.noData
          : rating.grade
            ? `${formatPercent(summary.accuracy)} · ${formatSeconds(summary.avgTimeMs ?? 0, 1)}${t.sec} · ${t.questions(summary.total)}`
            : t.gradePending(Math.max(0, 5 - rating.answers))}
      </p>
    </Link>
  );
}

function BackupPanel() {
  const { t } = useI18n();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);

  const exportData = () => {
    const blob = new Blob([serializeBackup(statsStore.current)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nlh-dealer-trainer-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const importFile = async (file: File) => {
    const data = parseBackup(await file.text());
    if (!data) return setMessage(t.importFailed);
    if (!window.confirm(t.importConfirm)) return;
    statsStore.replaceAll(data);
    setMessage(t.importDone(data.records.length));
  };

  return (
    <Panel className="mt-14 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-8 sm:p-6">
      <div className="flex-1">
        <h2 className="font-heading text-xl font-extrabold">{t.backupTitle}</h2>
        <p className="mt-1 text-sm leading-relaxed text-soft">{t.backupNote}</p>
        {message && <p className="mt-2 text-sm font-bold">{message}</p>}
      </div>
      <div className="flex gap-2">
        <Button onClick={exportData}>
          <Download className="h-[18px] w-[18px]" strokeWidth={2.4} /> {t.exportData}
        </Button>
        <Button onClick={() => fileRef.current?.click()}>
          <Upload className="h-[18px] w-[18px]" strokeWidth={2.4} /> {t.importData}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void importFile(f);
            e.target.value = "";
          }}
        />
      </div>
    </Panel>
  );
}
