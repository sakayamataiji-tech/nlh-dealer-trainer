"use client";
import { BrandMark } from "@/components/Brand";
import { LevelChip } from "@/features/training/SetupScreen";
import { EXPERIENCE_OPTIONS } from "@/stats/types";
import { statsStore } from "@/lib/statsStore";
import { LanguageToggle, useI18n } from "@/i18n";

/** First launch only: dealer experience sets the initial difficulty. */
export function Onboarding() {
  const { t } = useI18n();
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 sm:items-center sm:p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="onb-title" className="w-full max-w-lg animate-rise rounded-t-[28px] bg-well px-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-6 shadow-[0_-20px_60px_rgb(0_0_0/0.6)] sm:rounded-[28px] sm:p-8">
        <div className="flex items-center justify-between">
          <BrandMark className="h-12 w-12" />
          <LanguageToggle />
        </div>
        <p className="mt-4 text-[13px] font-semibold leading-relaxed text-soft">{t.onbAbout}</p>
        <h2 id="onb-title" className="mt-3 font-heading text-[1.625rem] font-black leading-tight sm:text-3xl">
          {t.onbTitle}
        </h2>
        <p className="mt-1.5 text-[15px] leading-relaxed text-soft">{t.onbBody}</p>
        <div className="mt-5 grid gap-2">
          {EXPERIENCE_OPTIONS.map((o) => (
            <button key={o.value} type="button" onClick={() => statsStore.setExperience(o.value)} className="key group flex h-[68px] items-center gap-4 rounded-2xl px-4 text-left">
              <LevelChip level={o.level} className="h-11 w-11 transition-transform group-hover:scale-110" />
              <span className="flex-1 text-lg font-extrabold">{t.experience[o.value]}</span>
              <span className="text-[13px] font-semibold text-soft">{t.onbFrom(o.level)}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
