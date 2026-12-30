"use client";
import { useState } from "react";
import type { RakeRule } from "@/engine/rake";
import type { HandEnding, NumericQuestion, RakeScenario } from "@/engine/scenarioTypes";
import { PotFigure } from "@/components/Chips";
import { NumberInput } from "@/components/NumberInput";
import { CardBack } from "@/components/PlayingCard";
import { PokerTable, useTableSizes } from "@/components/PokerTable";
import { useI18n } from "@/i18n";
import { formatChips } from "@/lib/utils";
import { Mark } from "./BoardCardStep";
import { ModeLayout, Question, Steps } from "./ModeLayout";
import type { ModeViewProps } from "./types";

/** MAX as chips with its size in BB, e.g. "15 (5BB)". */
export function capLabel(cap: number, bb: number): string {
  return `${formatChips(cap)} (${Number((cap / bb).toFixed(2))}BB)`;
}

/** Unrounded rake for the explanation, e.g. 3.7 or 166.25. */
export function formatExact(x: number): string {
  return Number(x.toFixed(4)).toLocaleString("en-US", { maximumFractionDigits: 4 });
}

const BOARD_COUNT: Record<HandEnding, number> = { "preflop-fold": 0, flop: 3, turn: 4, river: 5, "allin-runout": 5 };

/**
 * The hand is over and the final pot is on the table. The dealer takes the rake and the
 * jackpot drop (house rules from the settings) and states the payout, one number at a time.
 */
export function RakeMode({ scenario, answered, onAnswer, verdict }: ModeViewProps<RakeScenario>) {
  const { t } = useI18n();
  const [step, setStep] = useState(0);
  const [value, setValue] = useState("");
  const [amounts, setAmounts] = useState<Record<string, number>>({});
  const { rule, result: r, questions: qs } = scenario;
  const q = qs[step];

  const submit = () => {
    if (!value || !q) return;
    const next = { ...amounts, [q.key]: Number(value) };
    setAmounts(next);
    setValue("");
    if (step + 1 < qs.length) setStep(step + 1);
    else onAnswer({ mode: "rake", amounts: next });
  };
  const userAmounts = answered?.answer.mode === "rake" ? answered.answer.amounts : {};

  const table = (
    <PokerTable
      phoneFit="[--rest:476px] [--min:168px] [--max:264px] short:[--rest:418px] short:[--min:132px]"
      print="club"
      seats={[]}
      center={
        <div className="flex flex-col items-center gap-2 lg:gap-5">
          <BoardBacks count={BOARD_COUNT[scenario.ending]} />
          {answered ? (
            <div className="flex animate-pop flex-col items-center gap-2 lg:gap-4">
              <PotFigure label="PAYOUT" amount={r.payout} big />
              <p className="tabular text-base font-extrabold lg:text-2xl">
                {qs
                  .filter((qq) => qq.key !== "payout")
                  .map((qq) => `${qq.label} ${formatChips(qq.answer)}`)
                  .join("  ·  ")}
              </p>
            </div>
          ) : (
            <PotFigure amount={scenario.pot} big />
          )}
          {!answered && <div className="text-center text-sm font-bold lg:text-lg">{t.handEnding[scenario.ending]}</div>}
        </div>
      }
    />
  );

  const jackpotNote = rule.jackpot.enabled && !r.reason && r.jackpot === 0 ? t.jackpotSkipped(r.rake === 0 ? "no-rake" : "too-small") : null;

  const panel = answered ? (
    <>
      {verdict}
      <div className="flex animate-rise flex-col gap-3">
        <NumberResults questions={qs} parts={answered.grade.parts} user={userAmounts} />
        <div className="flex flex-col gap-1 text-sm leading-snug text-soft">
          {r.reason === "no-flop" ? (
            <p className="text-ivory">{t.noFlopNoDropApplied}</p>
          ) : (
            <>
              {scenario.ending === "allin-runout" && rule.noFlopNoDrop && <p className="text-ivory">{t.runoutNote}</p>}
              <p>
                {t.rakeExplain(
                  formatChips(scenario.pot),
                  rule.percent,
                  formatExact((scenario.pot * rule.percent) / 100),
                  formatChips(r.uncapped),
                  r.unit,
                  rule.rounding,
                  rule.cap && r.uncapped > rule.cap ? formatChips(rule.cap) : null,
                )}
              </p>
            </>
          )}
          {jackpotNote && <p>{jackpotNote}</p>}
          <p>{t.payoutExplain(formatChips(scenario.pot), formatChips(r.rake), r.jackpot ? formatChips(r.jackpot) : null, formatChips(r.payout))}</p>
        </div>
        <RuleStrip rule={rule} blinds={scenario.blinds} />
      </div>
    </>
  ) : (
    <>
      <div className="flex flex-col gap-1.5">
        <Question>{t.howMuch(q.label)}</Question>
        <RuleStrip rule={rule} blinds={scenario.blinds} />
      </div>
      <Steps current={step} steps={qs.map((qq) => ({ key: qq.key, label: qq.label, value: amounts[qq.key] === undefined ? undefined : formatChips(amounts[qq.key]) }))} />
      <NumberInput label={q.label} value={value} onChange={setValue} onSubmit={submit} />
    </>
  );
  return <ModeLayout table={table} panel={panel} />;
}

/** The board as it lay when the hand ended (face down: only the street matters here). */
function BoardBacks({ count }: { count: number }) {
  const { phone, board } = useTableSizes();
  const w = phone ? 28 : board * 0.62;
  return (
    <div className="flex items-end short:hidden" style={{ gap: w * 0.14, minHeight: w * 1.4 }}>
      {Array.from({ length: count }, (_, i) => (
        <CardBack key={i} w={w} />
      ))}
    </div>
  );
}

/** The room's rake rule at a glance. */
export function RuleStrip({ rule, blinds }: { rule: RakeRule; blinds: { sb: number; bb: number } }) {
  const { t } = useI18n();
  const items: [string, string][] = [
    [t.blindsLabel, `${formatChips(blinds.sb)}-${formatChips(blinds.bb)}`],
    [t.rakeWord, `${rule.percent}% ${t.roundingOptions[rule.rounding]}`],
    ["MAX", rule.cap ? capLabel(rule.cap, blinds.bb) : t.noCap],
    ...(rule.jackpot.enabled ? ([["Jackpot", formatChips(rule.jackpot.amount)]] as [string, string][]) : []),
    ...(rule.noFlopNoDrop ? ([["No flop, no drop", t.on]] as [string, string][]) : []),
  ];
  return (
    <dl className="tabular flex flex-wrap gap-x-3.5 gap-y-0.5 text-[13px] leading-snug">
      {items.map(([k, v]) => (
        <div key={k} className="flex gap-1.5">
          <dt className="text-soft">{k}</dt>
          <dd className="font-bold">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Right / wrong for every number that was asked, with the correct value large. */
export function NumberResults({ questions, parts, user }: { questions: readonly NumericQuestion[]; parts?: Record<string, boolean>; user: Record<string, number> }) {
  return (
    <div className="flex flex-col">
      {questions.map((qq) => {
        const ok = !!parts?.[qq.key];
        return (
          <div key={qq.key} className="grid grid-cols-[auto_1fr_auto_auto] items-baseline gap-x-3 border-t border-hair py-2 first:border-t-0 first:pt-0">
            <Mark ok={ok} className="self-center" />
            <span className="font-extrabold">{qq.label}</span>
            <span className="tabular text-[15px] font-bold text-bad line-through decoration-2">{!ok && (Number.isFinite(user[qq.key]) ? formatChips(user[qq.key]) : "–")}</span>
            <span className="tabular min-w-16 text-right text-2xl font-extrabold leading-none font-stretch-semi-expanded">{formatChips(qq.answer)}</span>
          </div>
        );
      })}
    </div>
  );
}
