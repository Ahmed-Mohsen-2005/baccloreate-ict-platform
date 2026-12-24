"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui";

/** Shown when a page cannot load its data (usually the database is unreachable). */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("app.error");
  return (
    <main id="main" className="mx-auto grid min-h-[80dvh] max-w-md place-content-center gap-4 px-5">
      <svg viewBox="0 0 200 60" className="w-full text-margin" fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 40h50l10-26 12 38 8-12h16M130 40h66" />
        <path d="M108 32l14 14M122 32l-14 14" />
      </svg>
      <h1 className="text-2xl font-extrabold">{t("title")}</h1>
      <p className="text-lg text-pencil">{t("body")}</p>
      <Button onClick={reset}>{t("retry")}</Button>
      {error.digest && <p className="text-xs text-pencil">{t("code", { code: error.digest })}</p>}
    </main>
  );
}
