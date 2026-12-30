import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/** Recessed surface for grouped content. */
export function Panel({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("well rounded-2xl", className)} {...props} />;
}

export function Label({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("text-[13px] font-bold text-soft", className)} {...props} />;
}

export function Kbd({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <kbd className={cn("hidden rounded-md bg-black/30 px-1.5 py-0.5 font-sans text-xs font-semibold text-soft md:inline-block", className)} {...props} />;
}
