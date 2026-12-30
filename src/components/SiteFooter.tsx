"use client";
import Link from "next/link";
import { SITE } from "@/config/site";
import { useI18n } from "@/i18n";

export function SiteFooter() {
  const { t } = useI18n();
  return (
    <footer className="mt-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pt-10 text-[13px] text-soft">
      <nav className="flex flex-wrap gap-x-5 gap-y-1">
        <Link href="/privacy/" className="hover:text-ivory hover:underline">
          {t.privacy}
        </Link>
        <Link href="/terms/" className="hover:text-ivory hover:underline">
          {t.terms}
        </Link>
        <Link href="/stats/" className="hover:text-ivory hover:underline">
          {t.backupLink}
        </Link>
      </nav>
      <span className="tabular">
        © {new Date().getFullYear()} {SITE.name} · v{SITE.version}
      </span>
    </footer>
  );
}
