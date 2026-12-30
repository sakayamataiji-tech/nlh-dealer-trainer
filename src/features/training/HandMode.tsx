"use client";
import { useCallback, useMemo, useState, type CSSProperties } from "react";
import type { Card } from "@/engine/cards";
import { boardCardsInBestFive } from "@/engine/boardSelection";
import { handName, type HandCategory } from "@/engine/handEvaluator";
import type { HandScenario } from "@/engine/scenarioTypes";
import { CardRow, PlayingCard } from "@/components/PlayingCard";
import { PokerTable, useTableSizes } from "@/components/PokerTable";
import { useI18n } from "@/i18n";
import { RightAnswer, YourAnswer } from "./Answers";
import { BoardCards, CardStepPanel, useBoardCardStep } from "./BoardCardStep";
import { ChoiceList } from "./ChoiceList";
import { ModeLayout, Question, Steps } from "./ModeLayout";
import type { ModeViewProps } from "./types";

/**
 * Step 1: name the best hand.
 * Step 2 (optional): push up the board cards that play in it, like a dealer does at showdown.
 */
export function HandMode({ scenario, answered, onAnswer, verdict }: ModeViewProps<HandScenario>) {
  const { t, lang } = useI18n();
  const [picked, setPicked] = useState<HandCategory | null>(null);
  const inCardStep = picked !== null && !answered;
  const choices = useMemo(
    // The one long name may break between its two words, nowhere else.
    () => scenario.choices.map((c) => ({ key: String(c), label: t.hand[c].replace("ストレートフラッシュ", "ストレート\u200bフラッシュ") })),
    [scenario, t],
  );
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

  const { hand } = scenario;
  const rightCards = boardCardsInBestFive(scenario.board, hand);
  const user = answered?.answer.mode === "hand" ? answered.answer : null;
  const parts = answered?.grade.parts;

  const table = (
    <PokerTable
      phoneFit="[--rest:368px] [--min:244px] [--max:410px] short:[--rest:303px]"
      print="spade"
      boardAt={0.64}
      seats={[]}
      center={<PlayerHand cards={scenario.hole} highlight={answered ? hand.bestFive : undefined} />}
      board={<BoardCards board={scenario.board} raised={answered ? rightCards : step.raised} interactive={inCardStep} onToggle={step.toggle} faded={!!answered} />}
    />
  );

  const panel =
    user && parts ? (
      <>
        {verdict}
        <div className="flex animate-rise flex-col gap-4">
          <RightAnswer title={hand.isRoyal ? t.royalFlush : t.hand[hand.category]} term={lang === "en" ? undefined : handName(hand)} cards={hand.bestFive}>
            {t.describeHand(hand)}
          </RightAnswer>
          {!answered.grade.correct && (
            <YourAnswer
              parts={[
                { ok: parts.category, label: t.stepHand, value: t.hand[user.category] },
                ...(scenario.requireBoardCards ? [{ ok: parts.cards, label: t.yourBoardCards, value: <CardRow cards={user.boardCards ?? []} size="xs" /> }] : []),
              ]}
              right={scenario.requireBoardCards && !parts.cards ? rightCards : undefined}
            />
          )}
        </div>
      </>
    ) : (
      <>
        {scenario.requireBoardCards && (
          <Steps
            current={inCardStep ? 1 : 0}
            onSelect={step.back}
            steps={[
              { key: "hand", label: t.stepHand, value: picked === null ? undefined : t.hand[picked] },
              { key: "cards", label: t.stepCards },
            ]}
          />
        )}
        {inCardStep ? (
          <CardStepPanel title={t.cardsQ(null)} count={step.raised.length} canSubmit={step.canSubmit} onSubmit={step.submit} />
        ) : (
          <>
            <Question sub={t.handQSub}>{t.handQ}</Question>
            <ChoiceList choices={choices} onPick={pick} columns="names" />
          </>
        )}
      </>
    );
  return <ModeLayout table={table} panel={panel} />;
}

/** The hand to read, across the table from the dealer. */
function PlayerHand({ cards, highlight }: { cards: Card[]; highlight?: readonly Card[] }) {
  const { t } = useI18n();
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
      <span className="rounded-full bg-ink/85 px-3 py-1 text-[13px] font-bold leading-none lg:py-1.5 lg:text-[15px]">{t.holeCards}</span>
    </div>
  );
}
