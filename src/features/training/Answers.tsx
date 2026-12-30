"use client";
import type { ReactNode } from "react";
import type { Card } from "@/engine/cards";
import { CardRow } from "@/components/PlayingCard";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { Mark } from "./BoardCardStep";

/** The right answer in large type, with its five cards and the reason. */
export function RightAnswer({ title, term, cards, children }: { title: ReactNode; /** The same in the dealer's (English) words. */ term?: string; cards?: Card[]; children?: ReactNode }) {
  const { t } = useI18n();
  return (
    <div>
      <div className="text-[13px] font-bold text-soft">{t.theAnswer}</div>
      <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2.5">
        <span className="font-heading text-[1.625rem] font-black leading-tight font-stretch-expanded">{title}</span>
        {term && <span className="text-sm font-bold text-soft">{term}</span>}
      </div>
      {children && <p className="mt-1 text-[15px] font-semibold leading-snug">{children}</p>}
      {cards && <CardRow cards={cards} size="sm" className="mt-2.5" />}
    </div>
  );
}

export interface AnswerPart {
  ok: boolean;
  label: string;
  value: ReactNode;
}

/** What was answered, part by part. Only shown after a mistake: a right answer is on the table already. */
export function YourAnswer({ parts, right }: { parts: AnswerPart[]; /** Board cards that would have been right. */ right?: Card[] }) {
  const { t } = useI18n();
  return (
    <div className="border-t border-hair pt-3">
      <div className="mb-2 text-[13px] font-bold text-soft">{t.yourAnswer}</div>
      <div className="grid grid-cols-[auto_auto_1fr] items-center gap-x-3 gap-y-2.5">
        {parts.map((p) => (
          <div key={p.label} className="contents">
            <Mark ok={p.ok} />
            <span className="text-[13px] font-bold text-soft">{p.label}</span>
            <span className="min-w-0 font-bold">{p.value}</span>
          </div>
        ))}
        {right && (
          <>
            <span />
            <span className="text-[13px] font-bold text-soft">{t.rightBoardCards}</span>
            <CardRow cards={right} size="xs" />
          </>
        )}
      </div>
    </div>
  );
}

export interface AmountRow {
  key: string;
  label: string;
  ok: boolean;
  answer: string;
  /** What was typed instead (only after a mistake). */
  typed: string | null;
  /** How the amount comes about, one line each. */
  how: (string | null | false)[];
}

/** Every amount that was asked: right or wrong, how it is worked out, and the right figure. */
export function AmountRows({ rows }: { rows: AmountRow[] }) {
  const { t } = useI18n();
  return (
    <ul className="flex flex-col">
      {rows.map((r, i) => (
        <li key={r.key} data-amount={r.key} className={cn("grid grid-cols-[auto_1fr_auto] gap-x-3 py-2.5", i > 0 ? "border-t border-hair" : "pt-0")}>
          <Mark ok={r.ok} className="mt-0.5" />
          <div className="min-w-0">
            <div className="font-extrabold leading-snug">{r.label}</div>
            {r.how.filter(Boolean).map((line, k) => (
              <div key={k} className={cn("tabular text-[13px] leading-snug", k > 0 && "text-soft")}>
                {line}
              </div>
            ))}
          </div>
          <div className="tabular text-right">
            <div className="text-xl font-extrabold leading-snug font-stretch-semi-expanded">{r.answer}</div>
            {r.typed !== null && (
              <div className="text-[13px] font-bold leading-snug text-bad">
                {t.yourAnswer} {r.typed}
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
