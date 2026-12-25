import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RunOnce } from "@/components/app/run-once";
import { WeeklyReport, type WeeklyReportData } from "@/components/app/weekly-report";
import { PublicShell } from "@/components/site/public-shell";
import { Link } from "@/i18n/navigation";
import { getViewer } from "@/lib/auth/viewer";
import { isReportKey, keyHash } from "@/lib/codes";
import { getSiteSettings } from "@/lib/curriculum";
import { createAdminClient } from "@/lib/supabase/admin";
import { readFacts } from "@/lib/weekly-report";
import { acknowledgeReport, openedReport } from "./actions";

export const dynamic = "force-dynamic";

// The title is the same for everyone: a chat preview must not name the student.
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: "titles" });
  return { title: t("report"), robots: { index: false, follow: false }, referrer: "no-referrer" };
}

type Props = { params: Promise<{ locale: string; key: string }>; searchParams: Promise<{ preview?: string }> };

/** One child, one week, first name only. The random key in the address is the permission, and it expires. */
export default async function ReportPage({ params, searchParams }: Props) {
  const { locale, key } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("follow.report");
  const [settings, viewer] = await Promise.all([getSiteSettings(), getViewer()]);
  const { data, error } = isReportKey(key) ? await createAdminClient().rpc("open_report", { p_hash: keyHash(key) }) : { data: null, error: null };
  if (error) throw new Error(`Could not open the report: ${error.message}`); // "expired" would be untrue
  // Built by app.open_report (migration 13).
  const report = data as WeeklyReportData | null;
  // A teacher looking at it must not count as the parent.
  const preview = viewer?.role === "teacher" || (await searchParams).preview === "1";

  return (
    <PublicShell settings={settings} viewer={viewer} locale={locale} showLogin={false}>
      <main id="main" className="mx-auto w-full max-w-6xl px-5 pt-6 sm:pt-10">
        {report ? (
          <>
            <WeeklyReport id={key} report={{ ...report, facts: readFacts(report.facts) }} acknowledge={preview ? undefined : acknowledgeReport} />
            {!preview && <RunOnce action={openedReport.bind(null, key)} />}
            <p className="mx-auto mt-10 max-w-2xl border-t border-ink/10 pt-5">{t("more")} <Link href="/login?as=parent" className="font-semibold underline underline-offset-4">{t("login")}</Link></p>
          </>
        ) : (
          <div className="mx-auto max-w-prose">
            <h1 className="text-3xl font-extrabold">{t("expiredTitle")}</h1>
            <p className="mt-2 text-lg">{t("expiredBody")}</p>
            <Link href="/login?as=parent" className="v2-cta mt-6 max-sm:w-full">{t("login")}</Link>
          </div>
        )}
      </main>
    </PublicShell>
  );
}
