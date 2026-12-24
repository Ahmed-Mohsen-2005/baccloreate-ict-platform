import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicShell } from "@/components/site/public-shell";
import { PageTitle } from "@/components/ui";
import { getViewer } from "@/lib/auth/viewer";
import { getCurriculum, getSiteSettings } from "@/lib/curriculum";
import { pageTitle } from "@/lib/page-title";
import { JoinForm } from "./join-form";

export const generateMetadata = pageTitle("join");

export default async function JoinPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("join");
  const [curriculum, settings, viewer] = await Promise.all([getCurriculum(), getSiteSettings(), getViewer()]);
  const grades = curriculum.map((g) => ({ id: g.id, label: locale === "ar" ? g.title_ar : g.title_en }));

  return (
    <PublicShell settings={settings} viewer={viewer} locale={locale}>
      <main id="main" className="mx-auto w-full max-w-md px-5 pt-8 sm:pt-14">
        <PageTitle intro={t("intro")}>{t("title")}</PageTitle>
        <JoinForm grades={grades} />
      </main>
    </PublicShell>
  );
}
