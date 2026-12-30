"use client";
import { useCallback } from "react";
import { explainPots } from "@/engine/explain";
import type { SidePotScenario } from "@/engine/scenarioTypes";
import { BetBadge } from "@/components/Chips";
import { NumberInput } from "@/components/NumberInput";
import { PokerTable } from "@/components/PokerTable";
import { Seat } from "@/components/table/Seat";
import { useI18n } from "@/i18n";
import { PHONE, useMedia } from "@/lib/useBox";
import { cn, formatChips } from "@/lib/utils";
import { ActionLogToggle } from "./ActionLog";
import { AmountRows } from "./Answers";
import { ModeLayout, Question, Steps } from "./ModeLayout";
import type { ModeViewProps } from "./types";
import { useAmounts } from "./useAmounts";

const potIndex = (key: string) => (key.startsWith("pot") ? Number(key.slice(3)) : null);

/** Every player's total bet lies on the table: work out each pot, then what goes back uncalled. */
export function SidePotMode({ scenario, answered, onAnswer, verdict }: ModeViewProps<SidePotScenario>) {
  const { t } = useI18n();
  const { questions: qs, potResult: pr } = scenario;
  const a = useAmounts(
    qs,
    useCallback((amounts: Record<string, number>) => onAnswer({ mode: "sidepot", amounts }), [onAnswer]),
  );
  const short = (id: string) => scenario.players.find((p) => p.id === id)!.name.replace("Player ", "");
  const returnTo = (key: string) => short(key.replace("return-", ""));
  const shortLabel = (key: string) => {
    const i = potIndex(key);
    return i === null ? t.returnShort(returnTo(key)) : t.potShort(i);
  };
  const question = (key: string) => {
    const i = potIndex(key);
    return i === null ? t.returnQ(returnTo(key)) : t.amountQ(t.potName(i));
  };

  const hint = (key: string) => {
    const i = potIndex(key);
    if (i === null) return t.returnSub;
    if (i > 0) return t.sidepotNextSub;
    return pr.anteTotal > 0 ? t.sidepotAnteSub : t.sidepotSub;
  };

  const n = scenario.players.length;
  const phone = useMedia(PHONE);
  const table = (
    <PokerTable
      print="diamond"
      phoneFit="[--rest:454px] [--min:204px] [--max:360px] short:[--rest:366px] short:[--min:190px]"
      center={
        answered ? (
          <dl className="grid animate-pop grid-cols-[auto_auto] items-baseline gap-x-2.5 gap-y-0.5 [text-shadow:0_1px_3px_rgb(0_0_0/0.5)] sm:gap-x-3 lg:gap-y-2">
            {scenario.pots.pots.map((p) => (
              <div key={p.index} className="contents">
                <dt className="text-right text-xs font-bold text-ivory/90 lg:text-base">{t.potShort(p.index)}</dt>
                <dd className="tabular text-right text-lg font-extrabold leading-tight font-stretch-semi-expanded sm:text-xl lg:text-4xl">{formatChips(p.amount)}</dd>
              </div>
            ))}
          </dl>
        ) : pr.anteTotal > 0 ? (
          <BetBadge amount={pr.anteTotal} label={t.ante} />
        ) : null
      }
      seats={scenario.players.map((p) => {
        const row = pr.breakdown.find((b) => b.playerId === p.id)!;
        const bet = pr.betContributions[p.id];
        return (
          <Seat
            key={p.id}
            label={short(p.id)}
            // Phones: up to nine seats in little room, so the bet hangs on the plate and the position is left out.
            sub={phone ? undefined : p.position}
            amount={phone && bet > 0 ? formatChips(bet) : undefined}
            state={row.folded ? "folded" : "in"}
            allIn={row.allIn}
            dense={phone && n >= 8}
            button={!phone && p.position.startsWith("BTN")}
          />
        );
      })}
      bets={
        phone
          ? undefined
          : scenario.players.map((p) => {
              const bet = pr.betContributions[p.id];
              const folded = pr.breakdown.find((b) => b.playerId === p.id)!.folded;
              return bet > 0 ? (
                <div key={p.id} className={cn(folded && "opacity-60")}>
                  <BetBadge amount={bet} size={n >= 7 ? "md" : "lg"} />
                </div>
              ) : null;
            })
      }
    />
  );

  const user = answered?.answer.mode === "sidepot" ? answered.answer.amounts : null;
  /** How each amount is worked out, step by step. */
  const how = (key: string): (string | false)[] => {
    const i = potIndex(key);
    if (i === null) {
      const id = key.replace("return-", "");
      const back = scenario.pots.returned.find((r) => r.playerId === id)!.amount;
      return [t.returnFormula(formatChips(pr.betContributions[id]), formatChips(pr.betContributions[id] - back)), t.uncalled];
    }
    const s = explainPots(scenario.pots)[i];
    const folded = s.others.reduce((sum, o) => sum + o.amount, 0);
    return [
      t.potFormula({
        level: formatChips(s.level),
        below: s.below > 0 ? formatChips(s.below) : null,
        players: s.players,
        folded: folded > 0 ? formatChips(folded) : null,
        ante: s.pot.deadMoney > 0 ? formatChips(s.pot.deadMoney) : null,
      }),
      t.contested(s.pot.eligible.map(short)),
    ];
  };

  const panel = answered && user ? (
    <>
      {verdict}
      <div className="flex animate-rise flex-col gap-1">
        <AmountRows
          rows={qs.map((q) => {
            const i = potIndex(q.key);
            const ok = !!answered.grade.parts?.[q.key];
            return { key: q.key, ok, label: i === null ? t.returnName(returnTo(q.key)) : t.potName(i), answer: formatChips(q.answer), typed: ok ? null : formatChips(user[q.key] ?? 0), how: how(q.key) };
          })}
        />
        <ActionLogToggle actions={scenario.actions} nameOf={short} />
      </div>
    </>
  ) : (
    <>
      <Steps
        current={a.step}
        onSelect={a.goTo}
        steps={qs.map((q) => ({ key: q.key, label: shortLabel(q.key), value: a.amounts[q.key] === undefined ? undefined : formatChips(a.amounts[q.key]) }))}
      />
      <Question sub={hint(a.question.key)}>{question(a.question.key)}</Question>
      <NumberInput {...a.input} label={question(a.question.key)} submitLabel={a.isLast ? t.answer : t.next} />
    </>
  );
  return <ModeLayout table={table} panel={panel} />;
}
