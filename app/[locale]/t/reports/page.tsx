import { getTranslations, setRequestLocale } from "next-intl/server";
import { ActionForm } from "@/components/app/action-form";
import { Button, PageTitle } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { platformName } from "@/lib/brand";
import { keyHash, reportKey } from "@/lib/codes";
import { getSiteSettings } from "@/lib/curriculum";
import { serverEnv } from "@/lib/env";
import { pageTitle } from "@/lib/page-title";
import { loadRoster } from "@/lib/quiz-data";
import { siteUrl } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";
import { addDays, readFacts, reportWeek } from "@/lib/weekly-report";
import { buildWaLink, reportMessage } from "@/lib/whatsapp";
import { markReportSent, prepareReports, saveReport } from "./actions";
import { ReportCard, type ReportCardData } from "./report-card";

export const generateMetadata = pageTitle("teacher.reports");

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ week?: string }> };

/** One tap writes the week's drafts; the teacher reads, changes and sends each one. */
export default async function ReportsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const now = new Date();
  const current = reportWeek(now);
  const week = (await searchParams).week === "last" ? addDays(current, -7) : current;
  const t = await getTranslations("teacher.reports");
  const tt = await getTranslations("titles.teacher");
  const supabase = await createClient();

  const [roster, reports, { data: groups }, { data: links }, { data: genders }, settings] = await Promise.all([
    loadRoster(supabase),
    supabase.from("weekly_reports").select("*").eq("week_start", week),
    supabase.from("groups").select("id, name"),
    supabase.from("guardianships").select("student_id, parent_id"),
    supabase.from("students").select("id, gender"),
    getSiteSettings(),
  ]);
  if (reports.error) throw new Error(`Could not load reports: ${reports.error.message}`);
  const parentIds = [...new Set((links ?? []).map((l) => l.parent_id))];
  const { data: parents } = parentIds.length ? await supabase.from("parents").select("id, phone_e164").in("id", parentIds).is("deleted_at", null) : { data: [] as { id: string; phone_e164: string }[] };
  const phone = new Map((parents ?? []).map((p) => [p.id, p.phone_e164]));
  const pepper = serverEnv().CODE_PEPPER;

  const cards: ReportCardData[] = roster.flatMap((s) => {
    const r = reports.data.find((x) => x.student_id === s.id);
    if (!r) return [];
    const key = reportKey(s.id, week, pepper);
    const gender = genders?.find((g) => g.id === s.id)?.gender ?? null;
    // Parents read Arabic by default; the page itself has a language switch.
    const text = reportMessage({ studentName: s.display_name.split(" ")[0]!, gender, platformName: platformName(settings, "ar", ""), url: `${siteUrl()}/r/${key}` });
    const phones = (links ?? []).filter((l) => l.student_id === s.id).flatMap((l) => phone.get(l.parent_id) ?? []);
    return [{
      id: r.id, studentId: s.id, name: s.display_name, group: groups?.find((g) => g.id === s.group_id)?.name ?? null, facts: readFacts(r.facts),
      text: { strength: r.strength ?? "", improve: r.improve ?? "", homeAction: r.home_action ?? "" },
      sentAt: r.sent_at, opened: Boolean(r.opened_at), seen: Boolean(r.seen_at), reply: r.reply,
      preview: r.key_hash === keyHash(key) ? `/r/${key}?preview=1` : null,
      links: phones.map((p) => ({ phone: p, href: buildWaLink(p, text) })),
    }];
  }).sort((a, b) => Number(Boolean(a.sentAt)) - Number(Boolean(b.sentAt)));

  const tab = (href: "/t/reports" | "/t/reports?week=last", active: boolean, label: string) => (
    <Link href={href} aria-current={active ? "page" : undefined} className="inline-flex min-h-11 items-center rounded-full bg-ink/6 px-4 font-semibold no-underline aria-[current=page]:bg-accent aria-[current=page]:text-paper">{label}</Link>
  );
  return (
    <>
      <PageTitle intro={t("intro")}>{tt("reports")}</PageTitle>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <nav className="flex flex-wrap gap-2">
          {tab("/t/reports", week === current, t("thisWeek"))}
          {tab("/t/reports?week=last", week !== current, t("lastWeek"))}
        </nav>
        <ActionForm action={prepareReports} done={t("prepared")}>
          <input type="hidden" name="week" value={week} />
          <Button type="submit" variant={cards.length ? "secondary" : "primary"}>{t(cards.length ? "refresh" : "prepare")}</Button>
        </ActionForm>
      </div>
      {cards.length === 0 ? (
        <p className="max-w-prose text-lg text-pencil">{t("none")}</p>
      ) : (
        <>
          <p className="mb-4 text-lg font-semibold" aria-live="polite">{t("count", { sent: cards.filter((c) => c.sentAt).length, total: cards.length, opened: cards.filter((c) => c.opened).length })}</p>
          <ul className="flex max-w-3xl flex-col gap-4">
            {cards.map((c) => <li key={`${c.id}-${week}`}><ReportCard data={c} save={saveReport} markSent={markReportSent} /></li>)}
          </ul>
        </>
      )}
    </>
  );
}
