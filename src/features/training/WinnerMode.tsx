"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { STREETS } from "@/engine/actions";
import type { Card } from "@/engine/cards";
import { boardCardsInBestFive } from "@/engine/boardSelection";
import { winReason } from "@/engine/explain";
import { buildPlaybackFrames } from "@/engine/playback";
import type { WinnerScenario } from "@/engine/scenarioTypes";
import { BetBadge } from "@/components/Chips";
import { CardRow } from "@/components/PlayingCard";
import { PokerTable, useTableSizes } from "@/components/PokerTable";
import { FaceDown } from "@/components/table/Seat";
import { cn, formatChips } from "@/lib/utils";
import { useI18n } from "@/i18n";
import { RightAnswer, YourAnswer } from "./Answers";
import { BoardCards, CardStepPanel, useBoardCardStep } from "./BoardCardStep";
import { ChoiceList } from "./ChoiceList";
import { ModeLayout, Question, Stages, Steps } from "./ModeLayout";
import { PlaybackControls, PlaybackSeat, usePlaybackSpeed } from "./Replay";
import { usePlayback } from "./usePlayback";
import type { ModeViewProps } from "./types";

/**
 * The hand is played out on a full table (bets, folds, flop / turn / river). At showdown the
 * remaining players turn their cards up.
 * Step 1: who wins (or split). Step 2 (optional): push up the board cards that play.
 * The answer timer starts at showdown.
 */
export function WinnerMode({ scenario, answered, onAnswer, verdict, startTimer }: ModeViewProps<WinnerScenario>) {
  const speed = usePlaybackSpeed();
  const { t } = useI18n();
  const frames = useMemo(() => buildPlaybackFrames(scenario.table, scenario.blinds, scenario.actions, { runoutTo: "river" }), [scenario]);
  const { frame, prev, done: showdown, skip } = usePlayback(frames, speed);
  useEffect(() => {
    if (!showdown) return;
    startTimer();
  }, [showdown, startTimer]);

  const [picked, setPicked] = useState<string | null>(null);
  const r = scenario.result;
  const nameOf = (id: string) => scenario.table.find((p) => p.id === id)?.position ?? id;
  const answerName = (key: string) => (key === "SPLIT" ? t.split : nameOf(key));
  const inCardStep = picked !== null && !answered;
  const choosing = showdown && !answered && picked === null;

  const choices = useMemo(
    () => scenario.choices.map((c, i) => (c.key === "SPLIT" ? { key: c.key, label: t.split, sub: t.splitTerm, hotkey: "0" } : { ...c, hotkey: String(i + 1) })),
    [scenario, t],
  );
  const pick = useCallback(
    (key: string) => {
      if (scenario.requireBoardCards) setPicked(key);
      else onAnswer({ mode: "winner", key });
    },
    [scenario.requireBoardCards, onAnswer],
  );
  const step = useBoardCardStep(
    scenario.board,
    inCardStep,
    useCallback((cards: Card[]) => picked && onAnswer({ mode: "winner", key: picked, boardCards: cards }), [picked, onAnswer]),
    useCallback(() => setPicked(null), []),
  );

  const collecting = frame.phase === "collect" && prev !== null;
  const view = collecting ? prev! : frame;
  const winHand = r.entries.filter((e) => e.rank === 1)[0].hand;
  const rightCards = boardCardsInBestFive(scenario.board, winHand);
  const user = answered?.answer.mode === "winner" ? answered.answer : null;
  const parts = answered?.grade.parts;
  const n = scenario.table.length;
  const inShowdown = (id: string) => scenario.players.some((p) => p.id === id);

  const table = (
    <PokerTable
      collecting={collecting}
      print="heart"
      // The full table needs room while everyone is in; at showdown the answers do.
      phoneFit={showdown ? "[--rest:318px] [--min:272px] [--max:420px] short:[--rest:262px] short:[--min:264px]" : "[--rest:250px] [--min:300px] [--max:420px] short:[--rest:262px]"}
      // Phones at showdown: only the players still in the hand, so their cards can be turned up large.
      gone={showdown ? scenario.table.map((p) => !inShowdown(p.id)) : undefined}
      center={
        showdown ? (
          <div className="animate-call font-heading text-2xl font-black leading-none [text-shadow:0_2px_8px_rgb(0_0_0/0.6)] lg:text-4xl">{t.showdown}</div>
        ) : (
          <div className="flex flex-col items-center gap-1 leading-none [text-shadow:0_1px_4px_rgb(0_0_0/0.45)]">
            <span className="font-heading text-base font-extrabold lg:text-2xl">{t.street[view.street]}</span>
            <span className="tabular min-h-5 text-lg font-extrabold lg:min-h-8 lg:text-3xl">{view.pot > 0 && `${t.pot} ${formatChips(view.pot)}`}</span>
          </div>
        )
      }
      board={
        <BoardCards
          board={scenario.board.slice(0, view.boardCount)}
          raised={answered ? rightCards : step.raised}
          interactive={inCardStep}
          onToggle={step.toggle}
          faded={!!answered}
        />
      }
      seats={scenario.table.map((p) => {
        const entry = r.entries.find((e) => e.id === p.id);
        const won = !!answered && entry?.rank === 1;
        const faceUp = showdown && inShowdown(p.id);
        const canPick = choosing && faceUp;
        return (
          // At showdown the hands on the table are answers too (the buttons serve keyboard and screen readers).
          <div key={p.id} data-pick={canPick ? p.id : undefined} onClick={canPick ? () => pick(p.id) : undefined} className={cn("transition-transform duration-150", canPick && "cursor-pointer hover:scale-105 active:scale-95")}>
            <PlaybackSeat
              id={p.id}
              label={p.position}
              view={view}
              done={showdown}
              state={won ? "won" : inCardStep && picked === p.id ? "picked" : undefined}
              cards={faceUp ? <HoleCards cards={p.hole} best={answered ? (won ? entry!.hand.bestFive : []) : undefined} /> : <FaceDown />}
            />
          </div>
        );
      })}
      bets={scenario.table.map((p) => (!showdown && view.fronts[p.id] > 0 ? <BetBadge amount={view.fronts[p.id]} size={n >= 7 ? "sm" : "md"} /> : null))}
    />
  );

  const reason = answered && winReason(r, (id) => scenario.players.find((p) => p.id === id)!.hole);
  const sorted = [...r.entries].sort((a, b) => a.rank - b.rank);

  const panel =
    user && parts && reason ? (
      <>
        {verdict}
        <div className="flex animate-rise flex-col gap-4">
          <RightAnswer title={t.winnerIs(r.winners.map(nameOf))} cards={winHand.bestFive}>
            {t.winReason(reason, "rival" in reason ? nameOf(reason.rival) : "")}
          </RightAnswer>
          {!answered.grade.correct && (
            <YourAnswer
              parts={[
                { ok: parts.winner, label: t.stepWinner, value: answerName(user.key) },
                // Board cards picked for the wrong winner say nothing about this hand.
                ...(parts.winner && scenario.requireBoardCards ? [{ ok: parts.cards, label: t.yourBoardCards, value: <CardRow cards={user.boardCards ?? []} size="xs" /> }] : []),
              ]}
              right={parts.winner && scenario.requireBoardCards && !parts.cards ? rightCards : undefined}
            />
          )}
          <ol className="flex flex-col">
            {sorted.map((e) => (
              <li key={e.id} className={cn("grid grid-cols-[2rem_3.5rem_1fr] items-baseline gap-2 border-t border-hair py-2 text-[15px]", e.rank !== 1 && "text-soft")}>
                <span className="tabular text-[13px] font-bold">{t.place(e.rank)}</span>
                <span className="font-extrabold font-stretch-semi-expanded">{nameOf(e.id)}</span>
                <span className="text-sm leading-snug">{t.describeHand(e.hand)}</span>
              </li>
            ))}
          </ol>
        </div>
      </>
    ) : !showdown ? (
      <>
        <Stages labels={[...STREETS.map((s) => t.street[s]), t.showdown]} current={STREETS.indexOf(view.street)} />
        <Question sub={t.winnerWatchSub}>{t.winnerWatch}</Question>
        <PlaybackControls skip={skip} />
      </>
    ) : (
      <>
        {scenario.requireBoardCards && (
          <Steps
            current={inCardStep ? 1 : 0}
            onSelect={step.back}
            steps={[
              { key: "winner", label: t.stepWinner, value: picked === null ? undefined : answerName(picked) },
              { key: "cards", label: t.stepCards },
            ]}
          />
        )}
        {inCardStep ? (
          <CardStepPanel title={t.cardsQ(picked === "SPLIT" ? null : nameOf(picked))} count={step.raised.length} canSubmit={step.canSubmit} onSubmit={step.submit} />
        ) : (
          <>
            <Question sub={t.winnerQSub}>{t.winnerQ}</Question>
            <ChoiceList choices={choices} onPick={pick} big columns={choices.length === 4 ? 2 : 3} />
          </>
        )}
      </>
    );
  return <ModeLayout table={table} panel={panel} />;
}

/** Hole cards turned up at a seat. `best` = the winning five (an empty list puts a losing hand in the shade). */
function HoleCards({ cards, best }: { cards: Card[]; best?: readonly Card[] }) {
  return <CardRow cards={cards} w={useTableSizes().hole} highlight={best} dimOthers={!!best} className="animate-pop" />;
}
