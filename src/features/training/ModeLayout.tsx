"use client";
import type { ReactNode } from "react";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";

/**
 * Table and dealer's console. Phones: the console is a tray under the table, running to the edges.
 * From iPad landscape up they stand side by side.
 *
 * Every console reads the same way from top to bottom: where you are (Steps or Stages), what is
 * asked (Question), and the thing to press.
 */
export function ModeLayout({ table, panel }: { table: ReactNode; panel: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-7 lg:px-6 lg:pb-6 xl:grid-cols-[minmax(0,1fr)_27rem]">
      <div className="flex min-w-0 shrink-0 items-center justify-center sm:px-5 sm:pb-5 lg:px-0 lg:pb-0">{table}</div>
      <div className="well relative z-10 flex min-w-0 flex-1 flex-col gap-3 rounded-t-[26px] px-4 pb-3.5 pt-3.5 short:gap-2 short:pb-2.5 short:pt-2.5 shadow-[0_-14px_30px_rgb(0_0_0/0.4)] sm:gap-4 sm:px-6 sm:pb-6 sm:pt-5 lg:my-auto lg:flex-none lg:rounded-[26px] lg:p-5 lg:shadow-none">{panel}</div>
    </div>
  );
}

export function Question({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div>
      <h2 className="font-heading text-[19px] font-extrabold leading-snug short:text-[17px] lg:text-2xl">{children}</h2>
      {sub && <p className="mt-0.5 text-[13px] leading-snug text-soft short:hidden lg:mt-1">{sub}</p>}
    </div>
  );
}

export interface StepItem {
  key: string;
  label: string;
  /** The answer given, once there is one. */
  value?: string;
}

const bar = (now: boolean, done: boolean) => cn("block h-1 rounded-full transition-colors duration-200", now ? "bg-ivory" : done ? "bg-ivory/60" : "bg-ivory/20");

/**
 * The way through one question: what is answered, what is asked now, what is still to come.
 * An answered step shows its answer, and pressing it goes back to correct it.
 */
export function Steps({ steps, current, onSelect }: { steps: StepItem[]; current: number; onSelect?: (i: number) => void }) {
  const { t } = useI18n();
  if (steps.length < 2) return null;
  return (
    <ol className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map((s, i) => {
        const now = i === current;
        const done = !now && s.value !== undefined;
        const fixable = done && !!onSelect;
        const body = (
          <>
            <span className={bar(now, done)} />
            <span className={cn("mt-1 block truncate text-xs font-bold leading-none", !now && "text-ivory/70")}>{s.label}</span>
            <span className="tabular mt-1 flex h-[17px] items-baseline gap-2 text-[15px] font-extrabold leading-none">
              <span className={cn("truncate", fixable && steps.length > 2 && "underline decoration-ivory/50 decoration-dotted underline-offset-[3px]")}>{done ? s.value : ""}</span>
              {/* Two steps leave room to say it; with more, the dotted line under the answer has to do. */}
              {fixable && steps.length === 2 && <span className="shrink-0 rounded-[5px] bg-ivory/15 px-1.5 py-0.5 text-xs font-bold">{t.fixIt}</span>}
            </span>
          </>
        );
        return (
          <li key={s.key} aria-current={now ? "step" : undefined} className="min-w-0">
            {fixable ? (
              <button type="button" tabIndex={-1} onClick={() => onSelect(i)} aria-label={`${s.label} ${s.value} ${t.fixIt}`} className="-mt-2 block w-full pt-2 text-left hover:text-ivory">
                {body}
              </button>
            ) : (
              <div>{body}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** How far the hand on the table has come. */
export function Stages({ labels, current }: { labels: string[]; current: number }) {
  return (
    <ol className="flex gap-1.5">
      {labels.map((label, i) => (
        <li key={label} aria-current={i === current ? "step" : undefined} className="flex-auto">
          <span className={bar(i === current, i < current)} />
          <span className={cn("mt-1 block text-center text-xs font-bold leading-none", i !== current && "text-ivory/60")}>{label}</span>
        </li>
      ))}
    </ol>
  );
}
