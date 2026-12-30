"use client";
import { CornerDownLeft, Delete } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n";
import { cn, formatChips } from "@/lib/utils";

const DIGITS = ["7", "8", "9", "4", "5", "6", "1", "2", "3", "00", "0", "000"];
/** Grid cells of the digit keys; the fourth column holds ⌫, clear and a tall confirm key. */
const KEY = "key tabular flex h-11 items-center justify-center rounded-xl text-[22px] font-bold disabled:opacity-40 short:h-[38px] sm:h-[52px]";

/**
 * Numeric answer input with an on-screen keypad (iPad / phone) and full keyboard support.
 * Digits are typed into the field — they are never used as choice shortcuts here.
 */
export function NumberInput({
  value,
  onChange,
  onSubmit,
  submitLabel,
  onBack,
  fresh = false,
  disabled,
  label,
  autoFocus = true,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  /** What the confirm key does next: go on to the next amount, or answer. */
  submitLabel: string;
  /** Esc: back to the amount before. */
  onBack?: () => void;
  /** `value` is an earlier answer: the first digit replaces it instead of being added. */
  fresh?: boolean;
  disabled?: boolean;
  label: string;
  autoFocus?: boolean;
}) {
  const { t } = useI18n();
  const ref = useRef<HTMLInputElement>(null);
  // On touch devices use the on-screen keypad only, so the OS keyboard never covers the table.
  const [touch, setTouch] = useState(false);
  useEffect(() => setTouch(window.matchMedia("(pointer: coarse)").matches), []);
  useEffect(() => {
    if (!autoFocus || disabled || !window.matchMedia("(pointer: fine)").matches) return;
    ref.current?.focus();
    if (fresh) ref.current?.select();
  }, [autoFocus, disabled, label, fresh]);

  const append = (s: string) => onChange(((fresh ? "" : value) + s).replace(/^0+(?=\d)/, "").slice(0, 10));
  const pretty = value ? formatChips(Number(value)) : "";

  return (
    <div className="flex flex-col gap-2 short:gap-1.5">
      <label className="block">
        <span className="sr-only">{label}</span>
        <input
          ref={ref}
          inputMode={touch ? "none" : "numeric"}
          readOnly={touch}
          data-answer-input
          autoComplete="off"
          disabled={disabled}
          value={pretty}
          onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, "").slice(0, 10))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.stopPropagation();
              if (value) onSubmit();
            } else if (e.key === "Escape" && onBack) {
              e.preventDefault();
              onBack();
            }
          }}
          placeholder="0"
          className={cn(
            "tabular h-12 w-full rounded-2xl bg-black/40 px-4 text-right text-[1.75rem] font-extrabold text-ivory outline-none ring-1 ring-inset ring-hair transition-shadow font-stretch-semi-expanded placeholder:text-ivory/20 selection:bg-ivory selection:text-ink focus:ring-2 focus:ring-ivory disabled:opacity-60 short:h-[42px] sm:h-16 sm:text-[2.375rem]",
            fresh && "text-ivory/60",
          )}
        />
      </label>
      <div className="grid grid-cols-4 grid-rows-4 gap-1.5 short:gap-[5px] sm:gap-2">
        {DIGITS.map((k, i) => (
          <button key={k} type="button" tabIndex={-1} disabled={disabled} onClick={() => append(k)} className={KEY} style={{ gridColumn: (i % 3) + 1, gridRow: Math.floor(i / 3) + 1 }}>
            {k}
          </button>
        ))}
        <button type="button" tabIndex={-1} disabled={disabled} onClick={() => onChange(value.slice(0, -1))} className={cn(KEY, "col-start-4 row-start-1 text-soft")} aria-label={t.deleteDigit}>
          <Delete className="h-6 w-6" />
        </button>
        <button type="button" tabIndex={-1} disabled={disabled} onClick={() => onChange("")} className={cn(KEY, "col-start-4 row-start-2 text-sm text-soft")}>
          {t.clear}
        </button>
        <button
          type="button"
          tabIndex={-1}
          data-enter
          disabled={disabled || !value}
          onClick={onSubmit}
          className="plaque col-start-4 row-span-2 row-start-3 flex flex-col items-center justify-center gap-1 rounded-xl text-base font-black"
        >
          <CornerDownLeft className="h-6 w-6" strokeWidth={2.6} />
          {submitLabel}
        </button>
      </div>
    </div>
  );
}
