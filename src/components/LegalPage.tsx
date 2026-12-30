"use client";
import { PageHeader } from "@/components/PageHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { useI18n } from "@/i18n";
import { SITE } from "@/config/site";
import type { LegalDoc } from "@/content/legal";
import type { Lang } from "@/i18n/messages";

/** Renders a legal document in the chosen language. */
export function LegalPage({ doc }: { doc: (lang: Lang) => LegalDoc }) {
  const { lang, t } = useI18n();
  const d = doc(lang);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 pb-8 sm:px-8">
      <PageHeader title={d.title} />
      <p className="mt-2 text-base leading-relaxed">{d.intro}</p>
      {d.sections.map((s) => (
        <section key={s.heading} className="mt-9">
          <h2 className="mb-2 text-xl font-extrabold">{s.heading}</h2>
          {s.body.map((p, i) => (
            <p key={i} className="mt-2 text-base leading-relaxed text-ivory/85">
              {p}
            </p>
          ))}
        </section>
      ))}
      <p className="mt-9 text-[13px] text-soft">{t.effectiveDate(SITE.legalDate)}</p>
      <SiteFooter />
    </main>
  );
}
