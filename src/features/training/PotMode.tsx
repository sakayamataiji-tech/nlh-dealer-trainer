"use client";
import { useEffect, useMemo, useState } from "react";
import type { PotScenario } from "@/engine/scenarioTypes";
import { buildPlaybackFrames } from "@/engine/playback";
import { BetBadge, PotFigure } from "@/components/Chips";
import { NumberInput } from "@/components/NumberInput";
import { CardBack } from "@/components/PlayingCard";
import { PokerTable } from "@/components/PokerTable";
import { FaceDown } from "@/components/table/Seat";
import { useI18n } from "@/i18n";
import { cn, formatChips } from "@/lib/utils";
import { ActionLogToggle } from "./ActionLog";
import { ModeLayout, Question, Steps } from "./ModeLayout";
import { formatExact, NumberResults, RuleStrip } from "./RakeMode";
import { PlaybackSeat, ReplayControls, STREET_LABEL, usePlaybackSpeed } from "./Replay";
import { usePlayback } from "./usePlayback";
import type { ModeViewProps } from "./types";

/**
 * The hand is replayed on the table: each player pushes chips in front of them, bets are
 * collected into the pot at the end of every street. No amounts are shown as text — the
 * dealer counts the chips. The answer timer starts when the playback ends.
 * (Not offered in the menu at the moment; see TRAINING_MODES.)
 */
export function PotMode({ scenario, answered, onAnswer, verdict, startTimer }: ModeViewProps<PotScenario>) {
  const speed = usePlaybackSpeed();
  const { t } = useI18n();
  const frames = useMemo(() => buildPlaybackFrames(scenario.players, scenario.blinds, scenario.actions), [scenario]);
  const { frame, prev, done, skip, replay } = usePlayback(frames, speed);
  const [value, setValue] = useState("");
  const [step, setStep] = useState(0);
  const [amounts, setAmounts] = useState<Record<string, number>>({});
  const r = scenario.result;

  useEffect(() => {
    if (done) startTimer();
  }, [done, startTimer]);

  // While collecting, show the previous frame's bets sliding into the pot.
  const collecting = frame.phase === "collect" && prev !== null;
  const view = collecting ? prev! : frame;
  const nameOf = (id: string) => scenario.players.find((p) => p.id === id)?.position ?? id;
  // POT, then (cash game) RAKE / JACKPOT / PAYOUT — one number at a time.
  const qs = scenario.questions;
  const q = qs[step];
  const submit = () => {
    if (!value || !done || !q) return;
    const next = { ...amounts, [q.key]: Number(value) };
    setAmounts(next);
    setValue("");
    if (step + 1 < qs.length) setStep(step + 1);
    else onAnswer({ mode: "pot", amounts: next });
  };
  const userAmounts: Record<string, number> = answered?.answer.mode === "pot" ? (answered.answer.amounts ?? { pot: answered.answer.amount ?? NaN }) : {};
  const rk = scenario.rake;
  const n = scenario.players.length;

  const table = (
    <PokerTable
      phoneFit="[--rest:470px] [--min:260px]"
      print="club"
      collecting={collecting}
      center={
        <div className="flex flex-col items-center gap-2">
          {/* The collected pot stays hidden: tracking it through the streets is the exercise. */}
          <PotFigure label={answered ? "POT" : STREET_LABEL[view.street]} amount={answered ? scenario.answer : view.pot > 0 ? "?" : "–"} />
          <div className="flex min-h-10 gap-1">
            {Array.from({ length: view.boardCount }, (_, i) => (
              <CardBack key={i} w={28} />
            ))}
          </div>
        </div>
      }
      seats={scenario.players.map((p) => (
        <PlaybackSeat key={p.id} id={p.id} label={p.position} view={view} done={done} cards={<FaceDown />} />
      ))}
      bets={scenario.players.map((p) => (view.fronts[p.id] > 0 ? <BetBadge amount={view.fronts[p.id]} size={n >= 7 ? "sm" : "md"} /> : null))}
    />
  );

  const panel = answered ? (
    <>
      {verdict}
      <div className="flex animate-rise flex-col gap-3">
        <NumberResults questions={qs} parts={answered.grade.parts ?? { pot: answered.grade.correct }} user={userAmounts} />
        <table className="tabular w-full text-[15px]">
          <tbody>
            {r.breakdown.map((b) => (
              <tr key={b.playerId} className={cn("border-t border-hair", b.folded && "text-soft")}>
                <td className="py-1.5 font-bold">{nameOf(b.playerId)}</td>
                <td className="text-right font-semibold">{formatChips(b.inPot)}</td>
                <td className="w-32 pl-2 text-right text-[13px] text-soft">
                  {b.returned > 0 ? t.returned(formatChips(b.contributed), formatChips(b.returned)) : b.folded ? "fold" : b.allIn ? "all-in" : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {r.anteTotal > 0 && (
          <p className="text-[13px] text-soft">
            {t.anteIncluded(formatChips(r.anteTotal))} ({scenario.blinds.anteType === "bb" ? t.anteBB : t.anteAll(formatChips(scenario.blinds.ante), n)})
          </p>
        )}
        {rk && (
          <>
            <p className="text-sm text-soft">
              {rk.reason === "no-flop"
                ? t.noFlopNoDropApplied
                : t.rakeExplain(
                    formatChips(scenario.answer),
                    rk.rule.percent,
                    formatExact((scenario.answer * rk.rule.percent) / 100),
                    formatChips(rk.uncapped),
                    rk.unit,
                    rk.rule.rounding,
                    rk.rule.cap && rk.uncapped > rk.rule.cap ? formatChips(rk.rule.cap) : null,
                  )}
            </p>
            <RuleStrip rule={rk.rule} blinds={scenario.blinds} />
          </>
        )}
        <ActionLogToggle actions={scenario.actions} nameOf={nameOf} />
      </div>
    </>
  ) : (
    <>
      <Question sub={done ? t.potSub(STREET_LABEL[scenario.askStreet]) : t.potPlaying}>{!q || q.key === "pot" ? t.potQ : t.howMuch(q.label)}</Question>
      <ReplayControls done={done} skip={skip} replay={replay} />
      <Steps current={step} steps={qs.map((qq) => ({ key: qq.key, label: qq.label, value: amounts[qq.key] === undefined ? undefined : formatChips(amounts[qq.key]) }))} />
      {q && (
        <div className={cn(!done && "pointer-events-none opacity-40")}>
          <NumberInput label={q.label} value={value} onChange={setValue} onSubmit={submit} disabled={!done} />
        </div>
      )}
    </>
  );
  return <ModeLayout table={table} panel={panel} />;
}
