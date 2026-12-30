"use client";
import { useState } from "react";
import type { SidePotScenario } from "@/engine/scenarioTypes";
import { BetBadge } from "@/components/Chips";
import { NumberInput } from "@/components/NumberInput";
import { PokerTable } from "@/components/PokerTable";
import { Seat } from "@/components/table/Seat";
import { useI18n } from "@/i18n";
import { PHONE, useMedia } from "@/lib/useBox";
import { cn, formatChips } from "@/lib/utils";
import { ActionLogToggle } from "./ActionLog";
import { Mark } from "./BoardCardStep";
import { ModeLayout, Question, Steps } from "./ModeLayout";
import type { ModeViewProps } from "./types";

export function SidePotMode({ scenario, answered, onAnswer, verdict }: ModeViewProps<SidePotScenario>) {
  const { t } = useI18n();
  const [step, setStep] = useState(0);
  const [value, setValue] = useState("");
  const [amounts, setAmounts] = useState<Record<string, number>>({});
  const q = scenario.questions[step];
  const pr = scenario.potResult;
  const short = (id: string) => scenario.players.find((p) => p.id === id)!.name.replace("Player ", "");
  /** pot0 → MAIN, pot1 → SIDE 1, return-S3 → 返却 D */
  const shortName = (key: string) => (key === "pot0" ? "MAIN" : key.startsWith("pot") ? `SIDE ${key.slice(3)}` : t.returnShort(short(key.replace("return-", ""))));

  const submit = () => {
    if (!value || !q) return;
    const next = { ...amounts, [q.key]: Number(value) };
    setAmounts(next);
    setValue("");
    if (step + 1 < scenario.questions.length) setStep(step + 1);
    else onAnswer({ mode: "sidepot", amounts: next });
  };

  const n = scenario.players.length;
  const phone = useMedia(PHONE);
  const table = (
    <PokerTable
      print="diamond"
      phoneFit="[--rest:440px] [--min:204px] [--max:300px] short:[--rest:356px] short:[--min:190px]"
      center={
        answered ? (
          <dl className="grid animate-pop grid-cols-[auto_auto] items-baseline gap-x-2.5 gap-y-0.5 [text-shadow:0_1px_3px_rgb(0_0_0/0.5)] sm:gap-x-3 lg:gap-y-2">
            {scenario.pots.pots.map((p) => (
              <div key={p.index} className="contents">
                <dt className="text-right text-xs font-bold text-ivory/90 lg:text-base">{shortName(`pot${p.index}`)}</dt>
                <dd className="tabular text-right text-lg font-extrabold leading-tight font-stretch-semi-expanded sm:text-xl lg:text-4xl">{formatChips(p.amount)}</dd>
              </div>
            ))}
          </dl>
        ) : pr.anteTotal > 0 ? (
          <BetBadge amount={pr.anteTotal} label="ANTE" />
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

  const panel = answered ? (
    <>
      {verdict}
      <div className="flex animate-rise flex-col">
        {scenario.questions.map((qq) => {
          const pot = scenario.pots.pots.find((p) => `pot${p.index}` === qq.key);
          const ok = !!answered.grade.parts?.[qq.key];
          return (
            <div key={qq.key} className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 border-t border-hair py-2.5 first:border-t-0 first:pt-0">
              <Mark ok={ok} />
              <div className="min-w-0">
                <div className="font-extrabold">{pot ? shortName(qq.key) : t.returnTo(short(qq.key.replace("return-", "")))}</div>
                {pot && (
                  <div className="text-[13px] text-soft">
                    {t.eligible(pot.eligible.map(short).join(" · "))}
                    {pot.deadMoney > 0 && ` · ${t.anteIncluded(formatChips(pot.deadMoney))}`}
                  </div>
                )}
              </div>
              <div className="tabular text-right leading-tight">
                <div className="text-xl font-extrabold font-stretch-semi-expanded">{formatChips(qq.answer)}</div>
                {!ok && <div className="text-[13px] font-bold text-bad line-through decoration-2">{formatChips(amounts[qq.key] ?? 0)}</div>}
              </div>
            </div>
          );
        })}
      </div>
      <ActionLogToggle actions={scenario.actions} nameOf={short} />
    </>
  ) : (
    <>
      <Question sub={pr.anteTotal > 0 ? t.sidepotAnteNote : t.sidepotNote}>{t.howMuch(shortName(q.key))}</Question>
      <Steps current={step} steps={scenario.questions.map((qq) => ({ key: qq.key, label: shortName(qq.key), value: amounts[qq.key] === undefined ? undefined : formatChips(amounts[qq.key]) }))} />
      <NumberInput label={shortName(q.key)} value={value} onChange={setValue} onSubmit={submit} />
    </>
  );
  return <ModeLayout table={table} panel={panel} />;
}
