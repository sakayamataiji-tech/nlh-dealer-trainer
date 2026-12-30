"use client";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n";
import { formatSeconds } from "@/lib/utils";

export function LiveTimer({ startedAt, stoppedMs }: { startedAt: number | null; stoppedMs: number | null }) {
  const { t } = useI18n();
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    if (stoppedMs !== null || startedAt === null) return;
    const id = setInterval(() => setNow(performance.now()), 50);
    return () => clearInterval(id);
  }, [startedAt, stoppedMs]);
  const ms = stoppedMs ?? (startedAt === null ? 0 : Math.max(0, now - startedAt));
  return (
    <div role="timer" className="tabular whitespace-nowrap text-right text-2xl font-extrabold leading-none font-stretch-semi-expanded lg:text-[2rem]">
      {formatSeconds(ms, stoppedMs === null ? 1 : 2)}
      <span className="ml-0.5 text-[13px] font-bold text-soft lg:text-base">{t.sec}</span>
    </div>
  );
}
