"use client";
import { useCallback } from "react";
import type { RakeResult, RakeRule } from "@/engine/rake";
import type { HandEnding, RakeScenario } from "@/engine/scenarioTypes";
import { PotFigure } from "@/components/Chips";
import { NumberInput } from "@/components/NumberInput";
import { CardBack } from "@/components/PlayingCard";
import { PokerTable, useTableSizes } from "@/components/PokerTable";
import { useI18n, type Messages } from "@/i18n";
import { cn, formatChips } from "@/lib/utils";
import { AmountRows } from "./Answers";
import { ModeLayout, Question, Steps } from "./ModeLayout";
import type { ModeViewProps } from "./types";
import { useAmounts } from "./useAmounts";

/** Unrounded rake for the explanation, e.g. 3.7 or 166.25. */
function formatExact(x: number): string {
  return Number(x.toFixed(4)).toLocaleString("en-US", { maximumFractionDigits: 4 });
}

const BOARD_COUNT: Record<HandEnding, number> = { "preflop-fold": 0, flop: 3, turn: 4, river: 5, "allin-runout": 5 };

export const amountQuestion = (t: Messages, key: string) => (key === "payout" ? t.payoutQ : t.amountQ(t.amountName[key]));

/** How rake, jackpot and payout come out of a pot, one short line each. */
export function rakeSteps(t: Messages, key: string, pot: number, rule: RakeRule, r: RakeResult, ranOut = false): (string | false)[] {
  if (key === "payout") return [r.rake + r.jackpot > 0 ? [pot, r.rake, r.jackpot].filter((x, i) => i === 0 || x > 0).map(formatChips).join(" − ") : t.payoutAll];
  if (r.reason === "no-flop") return [t.noFlopApplied];
  if (key === "jackpot") return [r.jackpot > 0 ? t.jackpotFixed : t.jackpotSkipped[r.rake === 0 ? "no-rake" : "too-small"]];
  const exact = Number(((pot * rule.percent) / 100).toFixed(4));
  return [
    t.rakeFormula({
      pot: formatChips(pot),
      pct: rule.percent,
      exact: formatExact(exact),
      rounded: exact === r.uncapped ? null : formatChips(r.uncapped),
      rounding: rule.rounding,
      cap: rule.cap > 0 && r.uncapped > rule.cap ? formatChips(rule.cap) : null,
    }),
    ranOut && rule.noFlopNoDrop && t.runoutNote,
  ];
}

/**
 * The hand is over and the final pot is on the table. The dealer takes the rake and the
 * jackpot drop (house rules from the settings) and states the payout, one number at a time.
 */
export function RakeMode({ scenario, answered, onAnswer, verdict }: ModeViewProps<RakeScenario>) {
  const { t } = useI18n();
  const { rule, result: r, questions: qs, pot } = scenario;
  const a = useAmounts(
    qs,
    useCallback((amounts: Record<string, number>) => onAnswer({ mode: "rake", amounts }), [onAnswer]),
  );
  const user = answered?.answer.mode === "rake" ? answered.answer.amounts : null;

  const table = (
    <PokerTable
      phoneFit="[--rest:476px] [--min:168px] [--max:320px] short:[--rest:418px] short:[--min:132px]"
      print="club"
      seats={[]}
      center={
        <div className="flex flex-col items-center gap-2 lg:gap-5">
          <BoardBacks count={BOARD_COUNT[scenario.ending]} />
          {answered ? (
            <div className="flex animate-pop flex-col items-center gap-2 lg:gap-4">
              <PotFigure label={t.amountName.payout} amount={r.payout} big />
              <p className="tabular text-sm font-bold lg:text-xl">
                {qs
                  .filter((q) => q.key !== "payout")
                  .map((q) => `${t.amountName[q.key]} ${formatChips(q.answer)}`)
                  .join("　")}
              </p>
            </div>
          ) : (
            <PotFigure label={t.pot} amount={pot} big />
          )}
          {!answered && <div className="text-center text-sm font-bold lg:text-lg">{t.handEnding[scenario.ending]}</div>}
        </div>
      }
    />
  );

  const panel =
    answered && user ? (
      <>
        {verdict}
        <div className="flex animate-rise flex-col gap-3">
          <AmountRows
            rows={qs.map((q) => {
              const ok = !!answered.grade.parts?.[q.key];
              return {
                key: q.key,
                ok,
                label: t.amountName[q.key],
                answer: formatChips(q.answer),
                typed: ok ? null : formatChips(user[q.key] ?? 0),
                how: rakeSteps(t, q.key, pot, rule, r, scenario.ending === "allin-runout"),
              };
            })}
          />
          <div className="border-t border-hair pt-3">
            <div className="mb-1 text-[13px] font-bold text-soft">{t.houseRules}</div>
            <RuleStrip rule={rule} blinds={scenario.blinds} />
          </div>
        </div>
      </>
    ) : (
      <>
        <Steps
          current={a.step}
          onSelect={a.goTo}
          steps={qs.map((q) => ({ key: q.key, label: t.amountShort[q.key], value: a.amounts[q.key] === undefined ? undefined : formatChips(a.amounts[q.key]) }))}
        />
        <div className="flex flex-col gap-1">
          <Question>{amountQuestion(t, a.question.key)}</Question>
          <RuleStrip rule={rule} blinds={scenario.blinds} focus={a.question.key} />
        </div>
        <NumberInput {...a.input} label={amountQuestion(t, a.question.key)} submitLabel={a.isLast ? t.answer : t.next} />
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

/** The house rules at a glance. While an amount is asked, the rules it depends on stand out. */
export function RuleStrip({ rule, blinds, focus }: { rule: RakeRule; blinds: { sb: number; bb: number }; focus?: string }) {
  const { t } = useI18n();
  const items: [text: string, matters: string[]][] = [
    [t.ruleRake(rule.percent, rule.rounding), ["rake"]],
    [rule.cap ? t.ruleCap(formatChips(rule.cap), String(Number((rule.cap / blinds.bb).toFixed(2)))) : t.noCap, ["rake"]],
    ...(rule.jackpot.enabled ? ([[t.ruleJackpot(formatChips(rule.jackpot.amount)), ["jackpot"]]] as [string, string[]][]) : []),
    ...(rule.noFlopNoDrop ? ([[t.ruleNoFlop, ["rake", "jackpot"]]] as [string, string[]][]) : []),
    // The blinds only set the cap, which is given in chips: no need for them while calculating.
    ...(focus ? [] : ([[t.ruleBlinds(formatChips(blinds.sb), formatChips(blinds.bb)), []]] as [string, string[]][])),
  ];
  return (
    <ul className="tabular flex flex-wrap gap-x-3.5 gap-y-0.5 text-[13px] leading-snug">
      {items.map(([text, matters]) => (
        <li key={text} className={cn("transition-colors duration-200", !focus || matters.includes(focus) ? "font-bold text-ivory" : "font-semibold text-soft")}>
          {text}
        </li>
      ))}
    </ul>
  );
}
