"use client";
import Link from "next/link";
import { ArrowRight, BarChart3 } from "lucide-react";
import { useStats } from "@/lib/statsStore";
import { byMode, summarize, todayRecords, weaknesses } from "@/stats/aggregate";
import { BrandMark } from "@/components/Brand";
import { HomeTable } from "@/components/home/HomeTable";
import { Onboarding } from "@/components/home/Onboarding";
import { SiteFooter } from "@/components/SiteFooter";
import { SITE } from "@/config/site";
import type { ActiveMode } from "@/engine/scenarioTypes";
import { LanguageToggle, useI18n } from "@/i18n";
import { formatPercent, formatSeconds } from "@/lib/utils";

export default function Home() {
  const stats = useStats();
  const { t } = useI18n();
  const today = stats ? summarize(todayRecords(stats.records)) : null;
  const weak = stats ? weaknesses(stats.records).slice(0, 2) : [];
  const modes = stats ? byMode(stats.records) : null;
  const accuracy = modes ? (Object.fromEntries(Object.entries(modes).map(([m, s]) => [m, s.accuracy])) as Record<ActiveMode, number | null>) : null;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 pb-6 pt-3 sm:px-8 sm:pt-6 2xl:max-w-[88rem]">
      {stats && stats.profile.experience === null && <Onboarding />}
      <header className="flex items-center gap-3">
        <BrandMark className="h-9 w-9 shrink-0 sm:h-12 sm:w-12" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[15px] font-extrabold leading-tight font-stretch-expanded max-[374px]:text-[13px] sm:text-2xl">{SITE.name}</h1>
          <p className="truncate text-xs font-semibold text-soft sm:mt-0.5 sm:text-[15px]">{t.tagline}</p>
        </div>
        <LanguageToggle className="shrink-0" />
        <Link href="/stats/" className="key hidden h-10 shrink-0 items-center gap-2 rounded-xl px-3.5 text-sm font-bold sm:flex">
          <BarChart3 className="h-[18px] w-[18px]" strokeWidth={2.4} /> {t.stats}
        </Link>
      </header>

      <div className="my-auto pt-4 sm:pt-[clamp(1rem,3svh,2rem)]">
        <HomeTable levels={stats?.settings.levels ?? null} accuracy={accuracy} />

        <section className="mt-6 grid gap-5 sm:mt-[clamp(1.5rem,4.5svh,3rem)] sm:grid-cols-[1fr_auto] sm:items-end">
          {stats && stats.records.length === 0 ? (
            <FirstTime />
          ) : (
            <>
              <dl className="grid grid-cols-3 gap-3 sm:flex sm:gap-12">
                <Figure label={t.todayAccuracy} value={formatPercent(today?.accuracy ?? null)} note={today?.total ? t.todayCount(today.correct, today.total) : t.notToday} />
                <Figure label={t.avgTime} value={today?.avgTimeMs != null ? formatSeconds(today.avgTimeMs, 1) : "—"} unit={today?.avgTimeMs != null ? t.sec : undefined} />
                <Figure label={t.streak} value={String(stats?.streak.current ?? 0)} />
              </dl>
              <div className="flex gap-2.5">
                <Link href="/train/weakness/" className="key group flex min-h-16 min-w-0 flex-1 items-center gap-3 rounded-2xl px-4 py-3 sm:min-w-80 sm:gap-4 sm:px-5">
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-extrabold">{t.weaknessCta}</span>
                    <span className="block text-[13px] leading-snug text-soft sm:truncate">
                      {weak.length ? weak.map((w) => (w.kind === "mode" ? t.modeName[w.key] : t.skill[w.key])).join(" / ") : t.modeDo.weakness}
                    </span>
                  </span>
                  <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" strokeWidth={2.5} />
                </Link>
                {/* Phones: the header has no room for this button. */}
                <Link href="/stats/" className="key flex w-20 shrink-0 flex-col items-center justify-center gap-1 rounded-2xl text-[13px] font-bold sm:hidden">
                  <BarChart3 className="h-5 w-5" strokeWidth={2.4} /> {t.stats}
                </Link>
              </div>
            </>
          )}
        </section>
      </div>
      <SiteFooter />
    </main>
  );
}

/** Nothing answered yet: where to begin. */
function FirstTime() {
  const { t } = useI18n();
  return (
    <>
      <div className="max-w-xl">
        <h2 className="font-heading text-lg font-extrabold leading-snug sm:text-2xl">{t.firstTitle}</h2>
        <p className="mt-1 text-[13px] leading-relaxed text-soft sm:text-[15px]">{t.firstBody}</p>
      </div>
      <Link href="/train/hand/" className="plaque group flex h-14 items-center justify-center gap-2 rounded-2xl px-6 text-lg font-extrabold sm:min-w-72">
        {t.firstCta} <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" strokeWidth={3} />
      </Link>
    </>
  );
}

function Figure({ label, value, unit, note }: { label: string; value: string; unit?: string; note?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[13px] font-semibold text-soft">{label}</dt>
      <dd className="tabular mt-0.5 text-[1.75rem] font-extrabold leading-none font-stretch-semi-expanded sm:text-[2.5rem]">
        {value}
        {unit && <span className="ml-1 text-sm font-bold text-soft sm:text-lg">{unit}</span>}
      </dd>
      {note && <dd className="tabular mt-1.5 text-xs text-soft">{note}</dd>}
    </div>
  );
}
