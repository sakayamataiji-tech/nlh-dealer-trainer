"use client";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ChevronDown, ChevronLeft, Play } from "lucide-react";
import { CHIP_COLORS } from "@/components/table/ChipRack";
import { TableLight, type LightState } from "@/components/table/TableLight";
import { TableTop } from "@/components/table/TableTop";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/panel";
import { CHIP_UNITS, RAKE_ROUNDINGS, toRakeRule } from "@/engine/rake";
import { SIDEPOT_LEVELS, WINNER_PLAYERS, WINNER_SHOWDOWN } from "@/engine/scenarioGenerator";
import { LEVELS, TRAINING_MODES, type ActiveMode, type Level } from "@/engine/scenarioTypes";
import { useI18n, type Messages } from "@/i18n";
import { statsStore, useStats } from "@/lib/statsStore";
import { PHONE, useBox, useMedia } from "@/lib/useBox";
import { cn, formatChips } from "@/lib/utils";
import { ANTE_OPTIONS, SESSION_LENGTHS, type PlayerSettingMode, type StatsData } from "@/stats/types";
import { suitOfMode, type SessionModeKey } from "./modeMeta";
import { RuleStrip } from "./RakeMode";

const LIT: LightState = { id: "setup", lap: null, verdict: null, gauge: 1 };

/** Before a session: what the training is, how it works, the level, and the settings that apply. */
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
  const title = t.modeName[modeKey];

  return (
    <div data-cloth={suit ?? "room"} className="mx-auto flex min-h-dvh w-full max-w-[1480px] flex-col">
      <header className="flex h-14 shrink-0 items-center px-3 short:h-11 lg:h-20 lg:px-6">
        <Link href="/" className="-ml-1 flex h-10 w-10 items-center justify-center rounded-xl text-soft hover:text-ivory" aria-label={t.backHome}>
          <ChevronLeft className="h-6 w-6" strokeWidth={2.6} />
        </Link>
      </header>
      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_25rem] lg:items-center lg:gap-7 lg:px-6 lg:pb-10 xl:grid-cols-[minmax(0,1fr)_27rem]">
        <div className="sm:px-5 sm:pb-5 lg:px-0 lg:pb-0">
          <div ref={ref} className="relative h-44 w-full short:h-36 sm:h-auto sm:aspect-[1.5]">
            <TableTop shape={shape} w={w} h={h} rail={rail} print={suit} quarters={suit ? undefined : ["spade", "heart", "diamond", "club"]} />
            <TableLight shape={shape} w={w} h={h} rail={rail} light={LIT} />
            <div className="absolute inset-x-0 top-1/2 -translate-y-[42%] text-center sm:bottom-1/2 sm:top-auto sm:mb-[5.5rem] sm:translate-y-0 xl:mb-[6.25rem]">
              <h1 className="font-heading text-[2.25rem] font-black leading-none font-stretch-expanded short:text-[2rem] sm:text-[2.75rem] xl:text-[3.5rem]">{title}</h1>
              <p className="mt-2.5 text-[15px] font-bold short:mt-2 sm:mt-2.5 sm:text-base xl:text-lg">{t.modeDo[modeKey]}</p>
            </div>
            {/* From tablets up, press the dealer button to start. */}
            <button
              type="button"
              data-start
              onClick={onStart}
              autoFocus
              className="puck absolute left-1/2 top-1/2 hidden h-36 w-36 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center transition-transform duration-200 hover:scale-[1.04] active:scale-95 sm:flex xl:h-40 xl:w-40"
            >
              <span className="absolute inset-[6.5%] rounded-full border border-ink/20" />
              <span className="font-heading text-2xl font-black leading-none font-stretch-expanded xl:text-[1.7rem]">{t.start}</span>
              <Kbd className="mt-2 bg-ink/8 text-ink/65">Space</Kbd>
            </button>
          </div>
        </div>

        <div className="well relative z-10 flex flex-1 flex-col gap-6 rounded-t-[26px] px-4 pb-32 pt-5 shadow-[0_-14px_30px_rgb(0_0_0/0.4)] sm:px-6 sm:pb-8 lg:max-h-[calc(100dvh-7.5rem)] lg:flex-none lg:overflow-y-auto lg:rounded-[26px] lg:p-6 lg:shadow-none">
          {fixedMode ? (
            <HowTo steps={t.howToSteps[fixedMode]({ cards: stats.settings.selectBoardCards, jackpot: stats.settings.cash.rake.jackpot.enabled })} />
          ) : (
            <div className="text-[15px] leading-relaxed">
              <p>{modeKey === "quick" ? t.quickInfo : stats.records.length === 0 ? t.weaknessNoData : t.weaknessInfo}</p>
              <h2 className="mb-1.5 mt-5 font-heading text-base font-extrabold">{t.levelsNow}</h2>
              <ul className="tabular grid grid-cols-2 gap-x-6 gap-y-1">
                {TRAINING_MODES.map((m) => (
                  <li key={m} className="flex justify-between gap-2 font-semibold">
                    <span className="text-soft">{t.modeName[m]}</span>
                    {t.level(stats.settings.levels[m])}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {fixedMode && level && (
            <Group label={t.levelLabel} note={levelHints(t, stats)[fixedMode][level - 1]}>
              <LevelChips level={level} onPick={(l) => statsStore.setLevel(fixedMode, l)} />
            </Group>
          )}
          <Group label={t.questionCount}>
            <div className="grid grid-cols-4 gap-1.5">
              {SESSION_LENGTHS.map((l) => (
                <Option key={String(l)} active={l === stats.settings.sessionLength} onClick={() => statsStore.setSessionLength(l)}>
                  {l === "endless" ? t.endless : t.sessionLen(l)}
                </Option>
              ))}
            </div>
          </Group>
          <SettingsFold modeKey={modeKey} />
          <p className="text-[13px] leading-snug text-soft">
            {t.timerNote}
            <span className="mt-1 hidden lg:block">{t.keyHelp}</span>
          </p>
          {/* Hints that the console scrolls when the rules are longer than the screen. */}
          <div className="pointer-events-none sticky -bottom-6 -mb-6 -mt-9 hidden h-9 shrink-0 bg-gradient-to-t from-well to-transparent lg:block" />
        </div>
      </div>

      {/* Phones: always in reach of the thumb. */}
      <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-well from-60% to-transparent px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-8 sm:hidden">
        <Button variant="primary" size="lg" className="h-16 w-full text-2xl font-black font-stretch-expanded" data-start onClick={onStart}>
          <Play className="h-6 w-6" fill="currentColor" strokeWidth={0} /> {t.start}
        </Button>
      </div>
    </div>
  );
}

/** How a question goes, step by step. */
function HowTo({ steps }: { steps: string[] }) {
  const { t } = useI18n();
  return (
    <section>
      <h2 className="mb-2.5 font-heading text-base font-extrabold">{t.howTo}</h2>
      <ol className="flex flex-col gap-2">
        {steps.map((s, i) => (
          <li key={s} className="flex items-start gap-2.5 text-[15px] font-semibold leading-snug">
            <span className="puck mt-px flex h-5 w-5 shrink-0 items-center justify-center text-xs font-black leading-none">{i + 1}</span>
            {s}
          </li>
        ))}
      </ol>
    </section>
  );
}

/** What each level brings (from the generator's settings), shown under the chips. */
function levelHints(t: Messages, stats: StatsData): Record<ActiveMode, string[]> {
  const chosen = (m: PlayerSettingMode) => stats.settings.players[m];
  const table = (m: "winner" | "sidepot", l: Level) => {
    const n = chosen(m);
    const [a, b] = m === "winner" ? WINNER_PLAYERS[l] : SIDEPOT_LEVELS[l].players;
    return n === "auto" ? t.people(a, b) : t.people(n, n);
  };
  const left = (l: Level) => {
    const n = chosen("winner");
    const max = n === "auto" ? 9 : n;
    return t.people(Math.min(max, WINNER_SHOWDOWN[l][0]), Math.min(max, WINNER_SHOWDOWN[l][1]));
  };
  return {
    hand: t.handHints,
    winner: LEVELS.map((l, i) => t.winnerHints(table("winner", l), left(l))[i]),
    sidepot: LEVELS.map((l, i) => t.sidepotHints(table("sidepot", l))[i]),
    rake: t.rakeHints,
  };
}

/** The settings in one line; the controls open on demand. */
function SettingsFold({ modeKey }: { modeKey: SessionModeKey }) {
  const stats = useStats();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  if (!stats) return null;
  const s = stats.settings;
  const mixed = modeKey === "quick" || modeKey === "weakness";
  const players = (m: PlayerSettingMode) => t.playersSummary(s.players[m] === "auto" ? null : (s.players[m] as number));
  const summary = {
    hand: [t.boardCardsSummary(s.selectBoardCards)],
    winner: [players("winner"), t.boardCardsSummary(s.selectBoardCards)],
    sidepot: [players("sidepot"), t.anteSummary[s.ante]],
    quick: [t.boardCardsSummary(s.selectBoardCards), t.anteSummary[s.ante]],
  };
  return (
    <section>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-heading text-base font-extrabold">{modeKey === "rake" ? t.houseRules : t.settings}</h2>
        <button type="button" data-settings aria-expanded={open} onClick={() => setOpen((v) => !v)} className="key flex h-9 shrink-0 items-center gap-1 rounded-lg pl-3 pr-2 text-[13px] font-bold">
          {open ? t.close : t.change}
          <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} strokeWidth={2.6} />
        </button>
      </div>
      {open ? (
        <div className="mt-4 flex animate-rise flex-col gap-6">
          <Settings modeKey={modeKey} />
        </div>
      ) : (
        <div className="mt-1.5 flex flex-col gap-1 text-[13px] leading-snug">
          {modeKey !== "rake" && <p className="font-bold">{summary[mixed ? "quick" : modeKey].join(" / ")}</p>}
          {(mixed || modeKey === "rake") && <RuleStrip rule={toRakeRule(s.cash.rake, s.cash.bb, s.cash.unit)} blinds={s.cash} />}
        </div>
      )}
    </section>
  );
}

/** Difficulty as chips, in the usual order of value: white, red, green, black, purple. */
function LevelChips({ level, onPick }: { level: Level; onPick: (l: Level) => void }) {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-5" role="group" aria-label={t.levelLabel}>
      {LEVELS.map((l) => (
        <button key={l} type="button" aria-label={t.level(l)} aria-pressed={l === level} onClick={() => onPick(l)} className="group flex justify-center py-1">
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
      <h2 className="mb-2.5 font-heading text-base font-extrabold">{label}</h2>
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
              {t.auto}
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
        <div>
          <Toggle label={t.boardCardsLabel} on={s.selectBoardCards} onChange={(on) => statsStore.setSelectBoardCards(on)} />
          <p className="mt-1 text-[13px] leading-snug text-soft">{t.boardCardsNote}</p>
        </div>
      )}
      {showAnte && (
        <Group label={t.anteLabel} note={t.anteNote}>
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
        <section>
          {mixed && <h2 className="mb-1 font-heading text-base font-extrabold">{t.houseRules}</h2>}
          <p className="mb-3 text-[13px] leading-snug text-soft">{t.houseRulesNote}</p>
          <div className="flex flex-col gap-4">
            <BlindsField sb={cash.sb} bb={cash.bb} />
            <div className="grid grid-cols-2 gap-2">
              <NumberField label={t.rakePercent} value={cash.rake.percent} step={0.5} onCommit={(v) => setRake({ percent: v })} />
              <NumberField label={t.rakeCap} value={cash.rake.capBB} step={0.5} hint={cap > 0 ? t.capHint(formatChips(cap)) : t.noCap} onCommit={(v) => setRake({ capBB: v })} />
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
            <Toggle label={t.noFlopNoDrop} sub={t.noFlopNoDropTerm} on={cash.rake.noFlopNoDrop} onChange={(on) => setRake({ noFlopNoDrop: on })} />
            <Toggle label={t.jackpotLabel} on={cash.rake.jackpot.enabled} onChange={(on) => setRake({ jackpot: { ...cash.rake.jackpot, enabled: on } })} />
            {cash.rake.jackpot.enabled && (
              <NumberField label={t.jackpotAmount} value={cash.rake.jackpot.amount} step={cash.unit} onCommit={(v) => setRake({ jackpot: { ...cash.rake.jackpot, amount: v } })} />
            )}
          </div>
        </section>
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

function Toggle({ label, sub, on, onChange }: { label: string; /** The rule's usual name. */ sub?: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex min-h-11 w-full items-center justify-between gap-4 text-left text-[15px] font-bold leading-snug">
      <span>
        {label}
        {sub && <span className="block text-[13px] font-semibold text-soft">{sub}</span>}
      </span>
      <span className={cn("relative h-8 w-14 shrink-0 rounded-full transition-colors", on ? "bg-ivory" : "bg-black/45 ring-1 ring-inset ring-hair")}>
        <span className={cn("absolute top-1 h-6 w-6 rounded-full transition-all", on ? "left-7 bg-ink" : "left-1 bg-ivory/60")} />
      </span>
    </button>
  );
}
