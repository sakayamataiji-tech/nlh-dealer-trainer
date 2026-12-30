import { cn, formatChips } from "@/lib/utils";

/** A chip seen from above: edge spots and an inlay, tinted with `currentColor`. */
export function Chip({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("shrink-0", className)} aria-hidden="true">
      <circle cx="20" cy="20" r="19.5" fill="currentColor" />
      <circle cx="20" cy="20" r="16.3" fill="none" stroke="#fff" strokeWidth="6.4" strokeDasharray="8.53 8.53" strokeDashoffset="4.26" opacity="0.95" />
      <circle cx="20" cy="20" r="19" fill="none" stroke="#000" strokeOpacity="0.35" />
      <circle cx="20" cy="20" r="11" fill="#fff" fillOpacity="0.16" stroke="#000" strokeOpacity="0.22" />
    </svg>
  );
}

/** Amount lying on the cloth: a chip and the number, no box around it. */
export function BetBadge({ amount, label, size = "md" }: { amount: number; label?: string; size?: "sm" | "md" | "lg" }) {
  return (
    <div
      key={amount}
      className={cn(
        "tabular flex animate-pop items-center gap-1.5 whitespace-nowrap font-extrabold [text-shadow:0_1px_3px_rgb(0_0_0/0.65)]",
        // Size and line height in one go: tailwind-merge drops a leading-* that comes before a text size.
        { sm: "text-[15px]/none sm:text-lg/none lg:text-xl/none", md: "text-[17px]/none sm:text-xl/none lg:text-[1.375rem]/none", lg: "text-[17px]/none sm:text-xl/none lg:text-2xl/none" }[size],
      )}
    >
      <Chip className={cn("text-[#15151b] drop-shadow-[0_2px_2px_rgb(0_0_0/0.5)]", size === "sm" ? "h-[15px] w-[15px] lg:h-[18px] lg:w-[18px]" : "h-[17px] w-[17px] lg:h-5 lg:w-5")} />
      {label && <span className="text-[13px] font-bold text-ivory/90">{label}</span>}
      <span>{formatChips(amount)}</span>
    </div>
  );
}

/** The pot in the middle of the table. */
export function PotFigure({ amount, label = "POT", big = false }: { amount: number | string; label?: string; big?: boolean }) {
  return (
    <div className="flex flex-col items-center leading-none [text-shadow:0_1px_4px_rgb(0_0_0/0.45)]">
      <span className={cn("font-bold text-ivory/90", big ? "text-sm lg:text-lg" : "text-[13px]")}>{label}</span>
      <span className={cn("tabular mt-1 font-extrabold font-stretch-semi-expanded", big ? "text-6xl lg:text-8xl" : "text-2xl lg:text-3xl")}>{typeof amount === "number" ? formatChips(amount) : amount}</span>
    </div>
  );
}
