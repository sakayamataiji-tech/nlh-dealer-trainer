"use client";
import Link from "next/link";
import { Shuffle } from "lucide-react";
import type { ActiveMode, Level } from "@/engine/scenarioTypes";
import { Suit } from "@/components/Suit";
import { TableLight, type LightState } from "@/components/table/TableLight";
import { TableTop } from "@/components/table/TableTop";
import { MODE_SLUG, MODE_SUIT } from "@/features/training/modeMeta";
import { useI18n } from "@/i18n";
import { PHONE, useBox, useMedia } from "@/lib/useBox";
import { cn, formatPercent } from "@/lib/utils";

const MODES: readonly ActiveMode[] = ["hand", "winner", "sidepot", "rake"];
const LIT: LightState = { id: "home", lap: null, verdict: null, gauge: 1 };

/**
 * The menu is a poker table seen from above, sewn from four cloths: pick a cloth to train that
 * skill, or the dealer button in the middle for a random mix.
 */
export function HomeTable({ levels, accuracy }: { levels: Record<ActiveMode, Level> | null; accuracy: Record<ActiveMode, number | null> | null }) {
  const { t } = useI18n();
  const [ref, { w, h }] = useBox<HTMLElement>();
  const phone = useMedia(PHONE);
  const rail = phone ? 13 : 24;
  // Tall tables (phones, portrait tablets) keep some corner, so the names have room.
  const radius = phone ? Math.min(w * 0.3, 118) : h > w * 0.52 ? h * 0.36 : undefined;
  return (
    <nav ref={ref} className="relative h-[clamp(22.5rem,57svh,31rem)] w-full sm:aspect-[1.35] sm:h-auto sm:max-h-[min(40rem,60svh)] lg:aspect-[2.2]">
      <TableTop shape="stadium" w={w} h={h} rail={rail} radius={radius} quarters={MODES.map((m) => MODE_SUIT[m])} lineInset={phone ? undefined : 62} />
      <TableLight shape="stadium" w={w} h={h} rail={rail} radius={radius} light={LIT} />
      <div className="absolute grid grid-cols-2 grid-rows-2 overflow-hidden" style={{ inset: rail, borderRadius: Math.max(0, (radius ?? h / 2) - rail) }}>
        {MODES.map((m, i) => (
          <Link
            key={m}
            href={`/train/${MODE_SLUG[m]}/`}
            data-cloth={MODE_SUIT[m]}
            className="group relative flex flex-col items-center justify-center overflow-hidden text-center outline-none"
          >
            <span className="absolute inset-0 bg-white opacity-0 transition-opacity duration-300 group-hover:opacity-[0.07] group-focus-visible:opacity-15 group-active:opacity-15" />
            <Suit
              suit={MODE_SUIT[m]}
              className={cn(
                "absolute left-1/2 top-1/2 h-[82%] -translate-x-1/2 -translate-y-1/2 text-lit opacity-70 transition-transform duration-500 ease-out group-hover:scale-110 sm:h-[96%]",
                i > 1 ? "mt-[7%] sm:mt-[1.5%]" : "-mt-[7%] sm:-mt-[1.5%]",
              )}
            />
            <span className={cn("relative flex flex-col items-center", i > 1 ? "translate-y-5 sm:translate-y-4" : "-translate-y-5 sm:translate-y-0")}>
              <span className="max-w-[9.5rem] font-heading text-2xl max-[379px]:text-[1.3125rem] font-black leading-[1.05] font-stretch-expanded sm:max-w-none sm:text-[2rem] lg:text-[2.75rem] 2xl:text-[3.25rem]">{t.modeName[m]}</span>
              <span className="mt-1.5 text-[13px] font-bold sm:text-base lg:mt-2.5 lg:text-lg">{t.modeDo[m]}</span>
              <span className="tabular mt-1.5 text-xs font-bold text-ivory/90 sm:text-sm">
                {t.homeMeta(levels?.[m] ?? 1, accuracy?.[m] != null ? formatPercent(accuracy[m]) : null)}
              </span>
            </span>
          </Link>
        ))}
      </div>
      <Link
        href="/train/quick/"
        className="puck absolute left-1/2 top-1/2 flex h-28 w-28 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center transition-transform duration-200 hover:scale-[1.04] active:scale-95 sm:h-40 sm:w-40 lg:h-44 lg:w-44 2xl:h-52 2xl:w-52"
      >
        <span className="absolute inset-[6.5%] rounded-full border border-ink/20" />
        <Shuffle className="h-4 w-4 sm:h-6 sm:w-6" strokeWidth={2.5} />
        <span className="mt-0.5 font-heading text-xl font-black leading-tight font-stretch-expanded sm:text-[1.75rem]">{t.modeName.quick}</span>
        <span className="text-[11px] font-bold sm:text-sm">{t.quickShort}</span>
      </Link>
    </nav>
  );
}
