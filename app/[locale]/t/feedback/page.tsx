import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { FeedbackBody } from "@/components/app/feedback-card";
import { PageTitle } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { loadFeedback, toFeedbackItem } from "@/lib/follow-up-data";
import { createClient } from "@/lib/supabase/server";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("teacher.feedback");

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ show?: string }> };
const FILTERS = [
  { key: "all", label: "filterAll" },
  { key: "unread", label: "filterUnread" },
  { key: "replied", label: "filterReplied" },
] as const;

/** Every feedback note across students: who has read it and who answered. */
export default async function FeedbackPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { show = "all" } = await searchParams;
  const t = await getTranslations("follow");
  const format = await getFormatter();
  const supabase = await createClient();

  const { data: students, error } = await supabase.from("students").select("id, display_name").is("deleted_at", null);
  if (error) throw new Error(`Could not load students: ${error.message}`);
  const name = new Map(students.map((s) => [s.id, s.display_name]));
  const notes = (await loadFeedback(supabase, [...name.keys()], 100)).filter(({ row, receipts }) =>
    show === "unread" ? row.audience !== "private" && receipts.length === 0 : show === "replied" ? receipts.some((r) => r.reply) : true,
  );
  const day = (iso: string) => format.dateTime(new Date(iso), { day: "numeric", month: "long", timeZone: "Africa/Cairo" });

  return (
    <>
      <PageTitle intro={t("page.intro")}>{t("page.title")}</PageTitle>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <nav className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <Link key={f.key} href={{ pathname: "/t/feedback", query: { show: f.key } }} aria-current={show === f.key ? "page" : undefined} className="inline-flex min-h-11 items-center rounded-full bg-ink/6 px-4 font-semibold no-underline aria-[current=page]:bg-accent aria-[current=page]:text-paper">
              {t(`page.${f.label}`)}
            </Link>
          ))}
        </nav>
        <Link href="/t/students" className="v2-cta">{t("page.choose")}</Link>
      </div>
      {notes.length === 0 && <p className="text-lg text-pencil">{t("page.empty")}</p>}
      <ol className="grid items-start gap-5 lg:grid-cols-2">
        {notes.map((n) => {
          const seen = n.receipts[0];
          return (
            <li key={n.row.id} className="v2-glass p-5">
              <p className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4">
                <Link href={`/t/students/${n.row.student_id}`} className="font-display text-lg font-extrabold underline-offset-4 hover:underline">{name.get(n.row.student_id)}</Link>
                <time dateTime={n.row.created_at} className="text-sm text-pencil">{day(n.row.created_at)}</time>
              </p>
              <FeedbackBody item={toFeedbackItem(n)} />
              <p className={`mt-4 ${seen ? "font-semibold text-accent" : "text-pencil"}`}>
                {n.row.audience === "private" ? t("audience.private") : seen ? t("history.seen", { date: day(seen.seen_at) }) : t("history.unseen")}
              </p>
              {n.receipts.filter((r) => r.reply).map((r) => (
                <p key={r.id} className="mt-3 whitespace-pre-line rounded-2xl bg-ink/6 p-4">
                  <span className="block text-sm font-semibold text-pencil">{t("history.reply")}</span>
                  {r.reply}
                </p>
              ))}
            </li>
          );
        })}
      </ol>
    </>
  );
}
