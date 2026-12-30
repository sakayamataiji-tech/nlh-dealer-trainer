"use client";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ChevronLeft, Play } from "lucide-react";
import { CHIP_COLORS } from "@/components/table/ChipRack";
import { TableLight, type LightState } from "@/components/table/TableLight";
import { TableTop } from "@/components/table/TableTop";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/panel";
import { CHIP_UNITS, RAKE_ROUNDINGS, toRakeRule } from "@/engine/rake";
import { SIDEPOT_LEVELS, WINNER_PLAYERS, WINNER_SHOWDOWN } from "@/engine/scenarioGenerator";
import { LEVELS, type ActiveMode, type Level } from "@/engine/scenarioTypes";
import { useI18n, type Messages } from "@/i18n";
import { statsStore, useStats } from "@/lib/statsStore";
import { PHONE, useBox, useMedia } from "@/lib/useBox";
import { cn, formatChips } from "@/lib/utils";
import { ANTE_OPTIONS, SESSION_LENGTHS, type PlayerSettingMode } from "@/stats/types";
import { MODE_META, suitOfMode, type SessionModeKey } from "./modeMeta";

const LIT: LightState = { id: "setup", lap: null, verdict: null, gauge: 1 };

/** Before a session: the table with its name on it, the difficulty, and the house rules that apply. */
export function SetupScreen({ modeKey, onStart }: { modeKey: SessionModeKey; onStart: () => void }) {
  const stats = useStats();
  const { t } = useI18n();
  const [ref, { w, h }] = useBox<HTMLDivElement>();
  const phone = useMedia(PHONE);
  if (!stats) return null;
  const suit = suitOfMode(modeKey);
  const fixedMode = modeKey === "quick" || modeKey === "weakness" ? null : modeKey;
  const level = fixedMode && stats.settings.levels[fixedMode];
  const rail = phone ? 14 : Math.round(Math.min(26, Math.max(18, w * 0.032)));
  const shape = phone ? "arch" : "stadium";

  return (
    <div data-cloth={suit ?? "room"} className="mx-auto flex min-h-dvh w-full max-w-[1480px] flex-col">
      <header className="flex h-14 shrink-0 items-center px-3 lg:h-20 lg:px-6">
        <Link href="/" className="-ml-1 flex h-10 w-10 items-center justify-center rounded-xl text-soft hover:text-ivory" aria-label="Home">
          <ChevronLeft className="h-6 w-6" strokeWidth={2.6} />
        </Link>
      </header>
      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_25rem] lg:items-center lg:gap-7 lg:px-6 lg:pb-10 xl:grid-cols-[minmax(0,1fr)_27rem]">
        <div className="sm:px-5 sm:pb-5 lg:px-0 lg:pb-0">
          <div ref={ref} className="relative h-52 w-full sm:h-auto sm:aspect-[1.5]">
            <TableTop shape={shape} w={w} h={h} rail={rail} print={suit} quarters={suit ? undefined : ["spade", "heart", "diamond", "club"]} />
            <TableLight shape={shape} w={w} h={h} rail={rail} light={LIT} />
            <div className="absolute inset-x-0 top-1/2 -translate-y-[42%] text-center sm:bottom-1/2 sm:top-auto sm:mb-[5.5rem] sm:translate-y-0 xl:mb-[6.25rem]">
              <h1 className={cn("font-black leading-none font-stretch-expanded sm:text-[2.5rem] xl:text-[3.25rem]", MODE_META[modeKey].title.length > 12 ? "text-[1.875rem]" : "text-[2.25rem]")}>{MODE_META[modeKey].title}</h1>
              <p className="mt-2.5 text-[15px] font-bold sm:mt-2 sm:text-base xl:text-lg">{t.modeSub[modeKey]}</p>
            </div>
            {/* From tablets up, press the dealer button to start. */}
            <button
              type="button"
              onClick={onStart}
              autoFocus
              className="puck absolute left-1/2 top-1/2 hidden h-36 w-36 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center transition-transform duration-200 hover:scale-[1.04] active:scale-95 sm:flex xl:h-40 xl:w-40"
            >
              <span className="absolute inset-[6.5%] rounded-full border border-ink/20" />
              <span className="text-2xl font-black leading-none font-stretch-expanded xl:text-[1.7rem]">START</span>
              <Kbd className="mt-2 bg-ink/8 text-ink/65">Space</Kbd>
            </button>
          </div>
        </div>

        <div className="well relative z-10 flex flex-1 flex-col gap-7 rounded-t-[26px] px-4 pb-32 pt-5 shadow-[0_-14px_30px_rgb(0_0_0/0.4)] sm:px-6 sm:pb-8 lg:max-h-[calc(100dvh-7.5rem)] lg:flex-none lg:overflow-y-auto lg:rounded-[26px] lg:p-6 lg:shadow-none">
          {fixedMode && level ? (
            <Group label={t.difficulty} note={levelHints(t)[fixedMode][level - 1]}>
              <LevelChips level={level} onPick={(l) => statsStore.setLevel(fixedMode, l)} />
            </Group>
          ) : (
            <p className="text-[15px] leading-relaxed">
              {modeKey === "weakness" ? (stats.records.length === 0 ? t.weaknessNoData : t.weaknessInfo) : t.quickInfo}
              <span className="mt-1 block text-[13px] text-soft">
                {t.levelsInfo((["hand", "winner", "sidepot", "rake"] as const).map((m) => `${MODE_META[m].title} ${stats.settings.levels[m]}`).join(" / "))}
              </span>
            </p>
          )}
          <Group label={t.sessionLabel}>
            <div className="grid grid-cols-4 gap-1.5">
              {SESSION_LENGTHS.map((l) => (
                <Option key={String(l)} active={l === stats.settings.sessionLength} onClick={() => statsStore.setSessionLength(l)}>
                  {l === "endless" ? "∞" : t.sessionLen(l)}
                </Option>
              ))}
            </div>
          </Group>
          <Settings modeKey={modeKey} />
          <p className="hidden text-[13px] text-soft md:block">{t.keyHelp}</p>
          {/* Hints that the console scrolls when the rules are longer than the screen. */}
          <div className="pointer-events-none sticky -bottom-6 -mb-6 -mt-14 hidden h-14 shrink-0 bg-gradient-to-t from-well to-transparent lg:block" />
        </div>
      </div>

      {/* Phones: always in reach of the thumb. */}
      <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-well from-60% to-transparent px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-8 sm:hidden">
        <Button variant="primary" size="lg" className="h-16 w-full text-2xl font-black font-stretch-expanded" onClick={onStart}>
          <Play className="h-6 w-6" fill="currentColor" strokeWidth={0} /> START
        </Button>
      </div>
    </div>
  );
}

/** Per-level description shown under the difficulty picker (derived from the generator settings). */
function levelHints(t: Messages): Record<ActiveMode, string[]> {
  const range = ([a, b]: readonly [number, number]) => t.people(a, b);
  const lv = [1, 2, 3, 4, 5] as const;
  return {
    hand: t.handHints,
    winner: lv.map((l, i) => t.winnerHint(range(WINNER_PLAYERS[l]), range(WINNER_SHOWDOWN[l])) + t.winnerExtras[i]),
    sidepot: lv.map((l, i) => `${range(SIDEPOT_LEVELS[l].players)}${t.sidepotExtras[i]}`),
    rake: t.rakeHints,
  };
}

/** Difficulty as chips, in the usual order of value: white, red, green, black, purple. */
function LevelChips({ level, onPick }: { level: Level; onPick: (l: Level) => void }) {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-5" role="group" aria-label={t.difficulty}>
      {LEVELS.map((l) => (
        <button key={l} type="button" aria-label={`LV ${l}`} aria-pressed={l === level} onClick={() => onPick(l)} className="group flex justify-center py-1">
          <LevelChip level={l} className={cn("h-[58px] w-[58px] transition-all duration-200", l === level ? "scale-110" : "scale-90 opacity-45 group-hover:opacity-80")} />
        </button>
      ))}
    </div>
  );
}

export function LevelChip({ level, className }: { level: Level; className?: string }) {
  const light = level === 1;
  return (
    <svg viewBox="0 0 64 64" className={cn("overflow-visible drop-shadow-[0_5px_6px_rgb(0_0_0/0.5)]", className)} aria-hidden="true">
      <circle cx="32" cy="32" r="31" fill={CHIP_COLORS[level - 1]} />
      <circle cx="32" cy="32" r="27" fill="none" stroke={light ? "#2b57b8" : "#f7f2e7"} strokeWidth="8" strokeDasharray="10.6 17.674" strokeDashoffset="5.3" />
      <circle cx="32" cy="32" r="30.5" fill="none" stroke="#000" strokeOpacity="0.28" />
      <circle cx="32" cy="32" r="20.5" fill={light ? "#fffdf7" : CHIP_COLORS[level - 1]} stroke={light ? "#000" : "#fff"} strokeOpacity={light ? 0.15 : 0.35} />
      <path d="M8 22A26 26 0 0 1 32 4.5" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.5" strokeLinecap="round" />
      <text x="32" y="41" textAnchor="middle" fontSize="25" fontWeight="900" fill={light ? "#14141a" : "#fff"} style={{ fontStretch: "110%" }}>
        {level}
      </text>
    </svg>
  );
}

const PLAYER_RANGE: Record<PlayerSettingMode, [number, number]> = { winner: [2, 9], pot: [2, 9], sidepot: [3, 9] };

function Group({ label, note, children }: { label: ReactNode; note?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2.5 text-base font-extrabold">{label}</h2>
      {children}
      {note && <p className="mt-2 text-[13px] leading-snug text-soft">{note}</p>}
    </section>
  );
}

function Option({ active, onClick, children, className }: { active: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={cn("key tabular h-11 rounded-xl px-1 text-[15px] font-bold", className)}>
      {children}
    </button>
  );
}

/** Player count / ante / board-card step / house rules, shown where they apply. */
function Settings({ modeKey }: { modeKey: SessionModeKey }) {
  const stats = useStats();
  const { t } = useI18n();
  if (!stats) return null;
  const s = stats.settings;
  const mixed = modeKey === "quick" || modeKey === "weakness";
  const playerMode: PlayerSettingMode | null = modeKey === "winner" || modeKey === "sidepot" ? modeKey : null;
  const showAnte = mixed || modeKey === "sidepot";
  const showCards = mixed || modeKey === "winner" || modeKey === "hand";
  const showCash = mixed || modeKey === "rake";
  const cash = s.cash;
  const setRake = (patch: Partial<typeof cash.rake>) => statsStore.setCash({ rake: { ...cash.rake, ...patch } });
  const cap = toRakeRule(cash.rake, cash.bb, cash.unit).cap;
  return (
    <>
      {playerMode && (
        <Group label={t.playersLabel} note={t.autoNote}>
          <div className="grid grid-cols-5 gap-1.5">
            <Option active={s.players[playerMode] === "auto"} onClick={() => statsStore.setPlayers(playerMode, "auto")}>
              AUTO
            </Option>
            {Array.from({ length: PLAYER_RANGE[playerMode][1] - PLAYER_RANGE[playerMode][0] + 1 }, (_, i) => PLAYER_RANGE[playerMode][0] + i).map((n) => (
              <Option key={n} active={s.players[playerMode] === n} onClick={() => statsStore.setPlayers(playerMode, n)}>
                {n}
              </Option>
            ))}
          </div>
        </Group>
      )}
      {showCards && (
        <Group label={mixed ? `${t.boardCardsLabel} (${MODE_META.hand.title} / ${MODE_META.winner.title})` : t.boardCardsLabel} note={t.boardCardsNote}>
          <div className="grid grid-cols-2 gap-1.5">
            <Option active={s.selectBoardCards} onClick={() => statsStore.setSelectBoardCards(true)}>
              {t.on}
            </Option>
            <Option active={!s.selectBoardCards} onClick={() => statsStore.setSelectBoardCards(false)}>
              {t.off}
            </Option>
          </div>
        </Group>
      )}
      {showAnte && (
        <Group label={mixed ? `${t.anteLabel} (${MODE_META.sidepot.title})` : t.anteLabel} note={t.anteNote}>
          <div className="grid grid-cols-3 gap-1.5">
            {ANTE_OPTIONS.map((o) => (
              <Option key={o} active={s.ante === o} onClick={() => statsStore.setAnte(o)} className="text-sm">
                {t.anteOptions[o]}
              </Option>
            ))}
          </div>
        </Group>
      )}
      {showCash && (
        <Group label={mixed ? `${t.cashLabel} (${MODE_META.rake.title})` : t.cashLabel}>
          <p className="-mt-1.5 mb-3 text-[13px] leading-snug text-soft">{t.cashNote}</p>
          <div className="flex flex-col gap-4">
            <BlindsField sb={cash.sb} bb={cash.bb} />
            <div className="grid grid-cols-2 gap-2">
              <NumberField label={t.rakePercent} value={cash.rake.percent} step={0.5} onCommit={(v) => setRake({ percent: v })} />
              <NumberField label={t.rakeCap} value={cash.rake.capBB} step={0.5} hint={cap > 0 ? `= ${formatChips(cap)}` : t.noCap} onCommit={(v) => setRake({ capBB: v })} />
            </div>
            <Field label={t.roundingLabel}>
              <div className="grid grid-cols-3 gap-1.5">
                {RAKE_ROUNDINGS.map((r) => (
                  <Option key={r} active={cash.rake.rounding === r} onClick={() => setRake({ rounding: r })} className="text-sm">
                    {t.roundingOptions[r]}
                  </Option>
                ))}
              </div>
            </Field>
            <Field label={t.chipUnitLabel} note={t.chipUnitNote(cash.unit)}>
              <div className="grid grid-cols-4 gap-1.5">
                {CHIP_UNITS.map((u) => (
                  <Option key={u} active={cash.unit === u} onClick={() => statsStore.setCash({ unit: u })}>
                    {u}
                  </Option>
                ))}
              </div>
            </Field>
            <Toggle label={t.noFlopNoDrop} on={cash.rake.noFlopNoDrop} onChange={(on) => setRake({ noFlopNoDrop: on })} />
            <Toggle label={t.jackpotLabel} on={cash.rake.jackpot.enabled} onChange={(on) => setRake({ jackpot: { ...cash.rake.jackpot, enabled: on } })} />
            {cash.rake.jackpot.enabled && (
              <NumberField label={t.jackpotAmount} value={cash.rake.jackpot.amount} step={cash.unit} onCommit={(v) => setRake({ jackpot: { ...cash.rake.jackpot, amount: v } })} />
            )}
          </div>
        </Group>
      )}
    </>
  );
}

function Field({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 text-[13px] font-bold text-soft">{label}</div>
      {children}
      {note && <p className="mt-1.5 text-[13px] leading-snug text-soft">{note}</p>}
    </div>
  );
}

/** Small-game presets; anything bigger is typed in. */
const BLIND_PRESETS = [
  { sb: 1, bb: 3 },
  { sb: 2, bb: 5 },
  { sb: 5, bb: 10 },
] as const;

function BlindsField({ sb, bb }: { sb: number; bb: number }) {
  const { t } = useI18n();
  const isPreset = BLIND_PRESETS.some((p) => p.sb === sb && p.bb === bb);
  const [custom, setCustom] = useState(!isPreset);
  return (
    <Field label={t.blindsLabel}>
      <div className="grid grid-cols-4 gap-1.5">
        {BLIND_PRESETS.map((p) => (
          <Option
            key={p.bb}
            active={!custom && p.sb === sb && p.bb === bb}
            onClick={() => {
              setCustom(false);
              statsStore.setCash({ sb: p.sb, bb: p.bb });
            }}
          >
            {p.sb}-{p.bb}
          </Option>
        ))}
        <Option active={custom} onClick={() => setCustom(true)}>
          {t.blindsCustom}
        </Option>
      </div>
      {custom && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <NumberField label="SB" value={sb} step={1} onCommit={(v) => statsStore.setCash({ sb: v })} />
          <NumberField label="BB" value={bb} step={1} onCommit={(v) => statsStore.setCash({ bb: v })} />
        </div>
      )}
      {sb > bb && <p className="mt-1.5 text-[13px] text-warn">{t.sbOverBb}</p>}
    </Field>
  );
}

/** Number setting that commits on blur / Enter (values are normalised by the store). */
function NumberField({ label, value, step, hint, onCommit }: { label: string; value: number; step: number; hint?: string; onCommit: (v: number) => void }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const commit = () => {
    const v = Number(text);
    if (Number.isFinite(v)) onCommit(v);
    else setText(String(value));
  };
  return (
    <label className="block">
      <span className="mb-1.5 flex justify-between gap-2 text-[13px] font-bold text-soft">
        {label} {hint && <span className="tabular text-ivory">{hint}</span>}
      </span>
      <input
        type="number"
        inputMode="decimal"
        min={0}
        step={step}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          e.stopPropagation();
        }}
        className="tabular h-12 w-full rounded-xl bg-black/40 px-3.5 text-right text-xl font-extrabold outline-none ring-1 ring-inset ring-hair focus:ring-2 focus:ring-ivory"
      />
    </label>
  );
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex min-h-11 items-center justify-between gap-4 text-left text-[15px] font-bold leading-snug">
      <span>{label}</span>
      <span className={cn("relative h-8 w-14 shrink-0 rounded-full transition-colors", on ? "bg-ivory" : "bg-black/45 ring-1 ring-inset ring-hair")}>
        <span className={cn("absolute top-1 h-6 w-6 rounded-full transition-all", on ? "left-7 bg-ink" : "left-1 bg-ivory/60")} />
      </span>
    </button>
  );
}
