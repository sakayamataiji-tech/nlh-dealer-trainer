"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Card } from "@/engine/cards";
import { boardCardsInBestFive } from "@/engine/boardSelection";
import { describeHand, handName } from "@/engine/handEvaluator";
import { buildPlaybackFrames } from "@/engine/playback";
import type { WinnerScenario } from "@/engine/scenarioTypes";
import { BetBadge } from "@/components/Chips";
import { CardRow } from "@/components/PlayingCard";
import { PokerTable, useTableSizes } from "@/components/PokerTable";
import { FaceDown } from "@/components/table/Seat";
import { cn, formatChips } from "@/lib/utils";
import { useI18n } from "@/i18n";
import { ChoiceList } from "./ChoiceList";
import { BoardCards, CardStepPanel, PartsResult, PickedSummary, useBoardCardStep } from "./BoardCardStep";
import { ModeLayout, Question } from "./ModeLayout";
import { PlaybackSeat, ReplayControls, STREET_LABEL, usePlaybackSpeed } from "./Replay";
import { usePlayback } from "./usePlayback";
import type { ModeViewProps } from "./types";

/**
 * The hand is played out on a full table (bets, folds, flop / turn / river). At showdown the
 * remaining players turn their cards up.
 * Step 1: who wins (or SPLIT). Step 2 (optional): push up the board cards that play.
 * The answer timer starts at showdown.
 */
export function WinnerMode({ scenario, answered, onAnswer, verdict, startTimer }: ModeViewProps<WinnerScenario>) {
  const speed = usePlaybackSpeed();
  const { t } = useI18n();
  const frames = useMemo(() => buildPlaybackFrames(scenario.table, scenario.blinds, scenario.actions, { runoutTo: "river" }), [scenario]);
  const { frame, prev, done, skip, replay } = usePlayback(frames, speed);
  useEffect(() => {
    if (!done) return;
    startTimer();
  }, [done, startTimer]);

  const [picked, setPicked] = useState<string | null>(null);
  const r = scenario.result;
  const nameOf = (id: string) => scenario.table.find((p) => p.id === id)?.position ?? id;
  const inCardStep = picked !== null && !answered;

  const choices = useMemo(
    () => scenario.choices.map((c, i) => ({ ...c, hotkey: c.key === "SPLIT" ? "0" : String(i + 1) })),
    [scenario],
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

  // Showdown = the playback reached its last frame (a replay hides the cards again).
  const showdown = done;
  const collecting = frame.phase === "collect" && prev !== null;
  const view = collecting ? prev! : frame;
  const winHand = r.entries.filter((e) => e.rank === 1)[0].hand;
  const trueBoardCards = boardCardsInBestFive(scenario.board, winHand);
  const userKey = answered?.answer.mode === "winner" ? answered.answer.key : null;
  const userCards = answered?.answer.mode === "winner" ? answered.answer.boardCards ?? [] : [];
  const n = scenario.table.length;
  const inShowdown = (id: string) => scenario.players.some((p) => p.id === id);

  const table = (
    <PokerTable
      collecting={collecting}
      print="heart"
      // The full table needs room while everyone is in; at showdown the answers do.
      phoneFit={showdown ? "[--rest:330px] [--min:272px] [--max:360px] short:[--rest:286px] short:[--min:264px]" : "[--rest:212px] [--min:300px] [--max:392px]"}
      // Phones at showdown: only the players still in the hand, so their cards can be turned up large.
      gone={showdown ? scenario.table.map((p) => !inShowdown(p.id)) : undefined}
      center={
        <div className={cn("flex flex-col items-center gap-1 leading-none transition-opacity duration-300 [text-shadow:0_1px_4px_rgb(0_0_0/0.45)]", showdown && "opacity-0")}>
          <span className="text-base font-extrabold font-stretch-expanded lg:text-2xl">{STREET_LABEL[view.street]}</span>
          <span className="tabular min-h-5 text-lg font-extrabold lg:min-h-8 lg:text-3xl">{view.pot > 0 && `POT ${formatChips(view.pot)}`}</span>
        </div>
      }
      board={
        <BoardCards
          board={scenario.board.slice(0, view.boardCount)}
          raised={answered ? trueBoardCards : step.raised}
          interactive={inCardStep}
          onToggle={step.toggle}
          faded={!!answered}
        />
      }
      seats={scenario.table.map((p) => {
        const entry = r.entries.find((e) => e.id === p.id);
        const won = !!answered && entry?.rank === 1;
        const faceUp = showdown && inShowdown(p.id);
        return (
          <PlaybackSeat
            key={p.id}
            id={p.id}
            label={p.position}
            view={view}
            done={done}
            state={won ? "won" : inCardStep && picked === p.id ? "picked" : undefined}
            cards={faceUp ? <HoleCards cards={p.hole} best={answered ? (won ? entry!.hand.bestFive : []) : undefined} /> : <FaceDown />}
          />
        );
      })}
      bets={scenario.table.map((p) => (!showdown && view.fronts[p.id] > 0 ? <BetBadge amount={view.fronts[p.id]} size={n >= 7 ? "sm" : "md"} /> : null))}
    />
  );

  const cardsTarget = userKey === "SPLIT" ? r.winners[0] : userKey;
  const cardsTargetHand = cardsTarget ? r.entries.find((e) => e.id === cardsTarget)?.hand : undefined;
  const sorted = [...r.entries].sort((a, b) => a.rank - b.rank);

  const panel = answered ? (
    <>
      {verdict}
      <div className="flex animate-rise flex-col gap-4">
        <div>
          <div className="text-[1.625rem] font-black leading-none font-stretch-expanded">
            {r.isSplit ? "SPLIT" : ""} {r.winners.map(nameOf).join(" / ")}
          </div>
          <div className="mt-1.5 text-[17px] font-bold">{handName(winHand)}</div>
          <CardRow cards={winHand.bestFive} size="sm" className="mt-3" />
        </div>
        {answered.grade.parts && (
          <PartsResult
            rows={[
              { ok: answered.grade.parts.winner, label: t.partWinner, value: userKey === "SPLIT" ? "SPLIT" : nameOf(userKey ?? "") },
              ...(scenario.requireBoardCards ? [{ ok: !!answered.grade.parts.cards, label: t.partBoard, value: <CardRow cards={userCards} size="xs" /> }] : []),
            ]}
            example={
              scenario.requireBoardCards && !answered.grade.parts.cards && cardsTarget && cardsTargetHand
                ? { label: t.exampleFor(nameOf(cardsTarget)), cards: boardCardsInBestFive(scenario.board, cardsTargetHand) }
                : undefined
            }
          />
        )}
        <ol className="flex flex-col">
          {sorted.map((e) => (
            <li key={e.id} className={cn("grid grid-cols-[1.25rem_4.25rem_1fr] items-baseline gap-2 border-t border-hair py-2 text-[15px]", e.rank !== 1 && "text-soft")}>
              <span className="tabular text-[13px]">{e.rank}</span>
              <span className="font-extrabold font-stretch-semi-expanded">{nameOf(e.id)}</span>
              <span className="text-sm leading-snug">{describeHand(e.hand)}</span>
            </li>
          ))}
        </ol>
      </div>
    </>
  ) : !showdown ? (
    <>
      <Question sub={t.winnerPlayingNote}>{t.winnerPlaying}</Question>
      <ReplayControls done={done} skip={skip} replay={replay} />
    </>
  ) : inCardStep ? (
    <>
      <PickedSummary label={t.partWinner} value={picked === "SPLIT" ? "SPLIT" : nameOf(picked!)} onBack={step.back} />
      <CardStepPanel title={t.cardsTitleWinner(picked === "SPLIT" ? null : nameOf(picked!))} count={step.raised.length} canSubmit={step.canSubmit} onSubmit={step.submit} />
    </>
  ) : (
    <>
      <Question>{t.winnerQ}</Question>
      <ChoiceList choices={choices} onPick={pick} answeredKey={null} correctKey={null} big columns={choices.length > 4 ? 3 : 2} />
      <ReplayControls done={done} skip={skip} replay={replay} />
    </>
  );
  return <ModeLayout table={table} panel={panel} />;
}

/** Hole cards turned up at a seat. `best` = the winning five (an empty list puts a losing hand in the shade). */
function HoleCards({ cards, best }: { cards: Card[]; best?: readonly Card[] }) {
  return <CardRow cards={cards} w={useTableSizes().hole} highlight={best} dimOthers={!!best} className="animate-pop" />;
}
