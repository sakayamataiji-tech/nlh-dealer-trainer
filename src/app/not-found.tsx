"use client";
import Link from "next/link";
import { useI18n } from "@/i18n";
import { CardBack, PlayingCard } from "@/components/PlayingCard";

export default function NotFound() {
  const { t } = useI18n();
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-4 text-center">
      <div className="flex gap-2" aria-hidden="true">
        <PlayingCard card="4s" size="lg" className="-rotate-6" />
        <CardBack size="lg" className="-translate-y-2" />
        <PlayingCard card="4h" size="lg" className="rotate-6" />
      </div>
      <h1 className="mt-8 text-2xl font-black">{t.notFoundTitle}</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-soft">{t.notFoundBody}</p>
      <Link href="/" className="plaque mt-7 flex h-14 items-center rounded-2xl px-8 text-lg font-extrabold">
        {t.backHome}
      </Link>
    </main>
  );
}
