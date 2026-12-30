"use client";
import { useCallback, useEffect, useMemo } from "react";
import type { PotScenario } from "@/engine/scenarioTypes";
import { STREETS } from "@/engine/actions";
import { buildPlaybackFrames } from "@/engine/playback";
import { BetBadge, PotFigure } from "@/components/Chips";
import { NumberInput } from "@/components/NumberInput";
import { CardBack } from "@/components/PlayingCard";
import { PokerTable } from "@/components/PokerTable";
import { FaceDown } from "@/components/table/Seat";
import { useI18n } from "@/i18n";
import { cn, formatChips } from "@/lib/utils";
import { ActionLogToggle } from "./ActionLog";
import { AmountRows } from "./Answers";
import { ModeLayout, Question, Stages, Steps } from "./ModeLayout";
import { amountQuestion, rakeSteps, RuleStrip } from "./RakeMode";
import { PlaybackControls, PlaybackSeat, usePlaybackSpeed } from "./Replay";
import type { ModeViewProps } from "./types";
import { useAmounts } from "./useAmounts";
import { usePlayback } from "./usePlayback";

/**
 * The hand is replayed on the table: each player pushes chips in front of them, bets are
 * collected into the pot at the end of every street. The answer timer starts when the playback ends.
 * (Not offered in the menu at the moment; see TRAINING_MODES.)
 */
export function PotMode({ scenario, answered, onAnswer, verdict, startTimer }: ModeViewProps<PotScenario>) {
  const speed = usePlaybackSpeed();
  const { t } = useI18n();
  const frames = useMemo(() => buildPlaybackFrames(scenario.players, scenario.blinds, scenario.actions), [scenario]);
  const { frame, prev, done, skip } = usePlayback(frames, speed);
  const { questions: qs, rake: rk } = scenario;
  const a = useAmounts(
    qs,
    useCallback((amounts: Record<string, number>) => onAnswer({ mode: "pot", amounts }), [onAnswer]),
  );
  useEffect(() => {
    if (done) startTimer();
  }, [done, startTimer]);

  // While collecting, show the previous frame's bets sliding into the pot.
  const collecting = frame.phase === "collect" && prev !== null;
  const view = collecting ? prev! : frame;
  const nameOf = (id: string) => scenario.players.find((p) => p.id === id)?.position ?? id;
  const user = answered?.answer.mode === "pot" ? (answered.answer.amounts ?? {}) : null;
  const n = scenario.players.length;

  const table = (
    <PokerTable
      phoneFit="[--rest:470px] [--min:260px]"
      print="club"
      collecting={collecting}
      center={
        <div className="flex flex-col items-center gap-2">
          {/* The collected pot stays hidden: tracking it through the streets is the exercise. */}
          <PotFigure label={answered ? t.pot : t.street[view.street]} amount={answered ? scenario.answer : view.pot > 0 ? "?" : "–"} />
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

  const panel =
    answered && user ? (
      <>
        {verdict}
        <div className="flex animate-rise flex-col gap-3">
          <AmountRows
            rows={qs.map((q) => {
              const ok = answered.grade.parts ? !!answered.grade.parts[q.key] : answered.grade.correct;
              return {
                key: q.key,
                ok,
                label: t.amountName[q.key],
                answer: formatChips(q.answer),
                typed: ok ? null : formatChips(user[q.key] ?? 0),
                how: rk && q.key !== "pot" ? rakeSteps(t, q.key, scenario.answer, rk.rule, rk) : [],
              };
            })}
          />
          <ul className="tabular text-[15px]">
            {scenario.result.breakdown.map((b) => (
              <li key={b.playerId} className={cn("flex justify-between border-t border-hair py-1.5", b.folded && "text-soft")}>
                <span className="font-bold">{nameOf(b.playerId)}</span>
                <span className="font-semibold">{formatChips(b.inPot)}</span>
              </li>
            ))}
          </ul>
          {rk && <RuleStrip rule={rk.rule} blinds={scenario.blinds} />}
          <ActionLogToggle actions={scenario.actions} nameOf={nameOf} />
        </div>
      </>
    ) : !done ? (
      <>
        <Stages labels={STREETS.map((s) => t.street[s])} current={STREETS.indexOf(view.street)} />
        <Question>{t.winnerWatch}</Question>
        <PlaybackControls skip={skip} />
      </>
    ) : (
      <>
        <Steps
          current={a.step}
          onSelect={a.goTo}
          steps={qs.map((q) => ({ key: q.key, label: t.amountShort[q.key], value: a.amounts[q.key] === undefined ? undefined : formatChips(a.amounts[q.key]) }))}
        />
        <Question>{amountQuestion(t, a.question.key)}</Question>
        <NumberInput {...a.input} label={amountQuestion(t, a.question.key)} submitLabel={a.isLast ? t.answer : t.next} />
      </>
    );
  return <ModeLayout table={table} panel={panel} />;
}
