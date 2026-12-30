"use client";
import { useCallback, useMemo, useState, type CSSProperties } from "react";
import type { Card } from "@/engine/cards";
import { boardCardsInBestFive } from "@/engine/boardSelection";
import { CATEGORY_LABEL, bestFiveRanks, handName, type HandCategory } from "@/engine/handEvaluator";
import type { HandScenario } from "@/engine/scenarioTypes";
import { CardRow, PlayingCard } from "@/components/PlayingCard";
import { PokerTable, useTableSizes } from "@/components/PokerTable";
import { useI18n } from "@/i18n";
import { ChoiceList } from "./ChoiceList";
import { BoardCards, CardStepPanel, PartsResult, PickedSummary, useBoardCardStep } from "./BoardCardStep";
import { ModeLayout, Question } from "./ModeLayout";
import type { ModeViewProps } from "./types";

/**
 * Step 1: name the best hand.
 * Step 2 (optional): push up the board cards that play in it, like a dealer does at showdown.
 */
export function HandMode({ scenario, answered, onAnswer, verdict }: ModeViewProps<HandScenario>) {
  const { t } = useI18n();
  const [picked, setPicked] = useState<HandCategory | null>(null);
  const inCardStep = picked !== null && !answered;
  const choices = useMemo(() => scenario.choices.map((c) => ({ key: String(c), label: CATEGORY_LABEL[c] })), [scenario]);
  const pick = useCallback(
    (key: string) => {
      const category = Number(key) as HandCategory;
      if (scenario.requireBoardCards) setPicked(category);
      else onAnswer({ mode: "hand", category });
    },
    [scenario.requireBoardCards, onAnswer],
  );
  const step = useBoardCardStep(
    scenario.board,
    inCardStep,
    useCallback((cards: Card[]) => picked !== null && onAnswer({ mode: "hand", category: picked, boardCards: cards }), [picked, onAnswer]),
    useCallback(() => setPicked(null), []),
  );

  const best = scenario.hand.bestFive;
  const trueBoardCards = boardCardsInBestFive(scenario.board, scenario.hand);
  const userCat = answered?.answer.mode === "hand" ? answered.answer.category : null;
  const userCards = answered?.answer.mode === "hand" ? answered.answer.boardCards ?? [] : [];

  const table = (
    <PokerTable
      phoneFit="[--rest:379px] [--min:244px] [--max:340px] short:[--rest:258px]"
      print="spade"
      boardAt={0.64}
      seats={[]}
      center={<PlayerHand cards={scenario.hole} highlight={answered ? best : undefined} />}
      board={<BoardCards board={scenario.board} raised={answered ? trueBoardCards : step.raised} interactive={inCardStep} onToggle={step.toggle} faded={!!answered} />}
    />
  );

  const panel = answered ? (
    <>
      {verdict}
      <div className="flex animate-rise flex-col gap-4">
        <div>
          <div className="text-[1.625rem] font-black leading-none font-stretch-expanded">{handName(scenario.hand)}</div>
          <div className="mt-3 flex items-center gap-3">
            <CardRow cards={best} size="sm" />
            <span className="sr-only">{bestFiveRanks(scenario.hand)}</span>
          </div>
        </div>
        {answered.grade.parts && userCat !== null && (
          <PartsResult
            rows={[
              { ok: answered.grade.parts.category, label: t.partHand, value: CATEGORY_LABEL[userCat] },
              ...(scenario.requireBoardCards ? [{ ok: !!answered.grade.parts.cards, label: t.partBoard, value: <CardRow cards={userCards} size="xs" /> }] : []),
            ]}
            example={scenario.requireBoardCards && !answered.grade.parts.cards ? { label: t.example, cards: trueBoardCards } : undefined}
          />
        )}
      </div>
    </>
  ) : inCardStep ? (
    <>
      <PickedSummary label={t.partHand} value={CATEGORY_LABEL[picked!]} onBack={step.back} />
      <CardStepPanel title={t.cardsTitleHand} count={step.raised.length} canSubmit={step.canSubmit} onSubmit={step.submit} />
    </>
  ) : (
    <>
      <Question>{t.handQ}</Question>
      <ChoiceList choices={choices} onPick={pick} answeredKey={null} correctKey={null} compact />
    </>
  );
  return <ModeLayout table={table} panel={panel} />;
}

/** The hand to read, across the table from the dealer. */
function PlayerHand({ cards, highlight }: { cards: Card[]; highlight?: readonly Card[] }) {
  const { board, phone } = useTableSizes();
  const w = Math.round(board * (phone ? 1.04 : 1.12));
  return (
    <div className="flex flex-col items-center gap-1.5 lg:gap-2">
      <div className="flex" style={{ gap: w * 0.07 }}>
        {cards.map((c, i) => (
          <div key={c} className="animate-deal" style={{ "--dx": `${(0.5 - i) * w}px`, "--dy": `${w * 2.6}px`, "--dr": `${i ? 10 : -10}deg`, animationDelay: `${i * 45}ms` } as CSSProperties}>
            <PlayingCard card={c} w={w} highlight={!!highlight?.includes(c)} dim={!!highlight && !highlight.includes(c)} />
          </div>
        ))}
      </div>
      <span className="rounded-full bg-ink/85 px-3 py-1 text-[13px] lg:py-1.5 font-bold leading-none font-stretch-semi-expanded lg:text-[15px]">PLAYER</span>
    </div>
  );
}
