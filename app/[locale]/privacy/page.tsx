import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicShell } from "@/components/site/public-shell";
import { getViewer } from "@/lib/auth/viewer";
import { getSiteSettings } from "@/lib/curriculum";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("privacy");

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("privacy");
  const sections = t.raw("sections") as { h: string; p: string }[];
  const [settings, viewer] = await Promise.all([getSiteSettings(), getViewer()]);

  return (
    <PublicShell settings={settings} viewer={viewer} locale={locale}>
      <main id="main" className="mx-auto w-full max-w-prose px-5 pt-8">
        <h1 className="text-3xl font-extrabold">{t("title")}</h1>
        <p className="text-xs text-pencil">{t("updated")}</p>
        {sections.map((s) => (
          <section key={s.h} className="mt-6">
            <h2 className="text-lg font-extrabold">{s.h}</h2>
            <p className="mt-1">{s.p}</p>
          </section>
        ))}
      </main>
    </PublicShell>
  );
}
