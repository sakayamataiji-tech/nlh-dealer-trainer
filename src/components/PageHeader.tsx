"use client";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { LanguageToggle, useI18n } from "@/i18n";

/** Header of the reading pages (stats, legal): back, title, language. */
export function PageHeader({ title }: { title: string }) {
  const { t } = useI18n();
  return (
    <header className="flex h-16 items-center gap-1 sm:h-20">
      <Link href="/" className="-ml-2 flex h-11 w-10 shrink-0 items-center justify-center rounded-xl text-soft hover:text-ivory" aria-label={t.backHome}>
        <ChevronLeft className="h-6 w-6" strokeWidth={2.6} />
      </Link>
      <h1 className="min-w-0 flex-1 truncate font-heading text-xl font-black font-stretch-expanded max-[374px]:text-lg sm:text-3xl">{title}</h1>
      <LanguageToggle className="shrink-0" />
    </header>
  );
}
