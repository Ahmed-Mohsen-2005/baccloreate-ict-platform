import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { PageTitle } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { loadPastSessions, loadTodaySessions } from "@/lib/today-sessions";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("teacher.attendance");

/** Today's classes, the running one first in colour, and the last two weeks for corrections. */
export default async function ClassesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("teacher.attendance");
  const tc = await getTranslations("common");
  const format = await getFormatter();
  const supabase = await createClient();
  const now = new Date();
  const [sessions, past] = await Promise.all([loadTodaySessions(supabase, now), loadPastSessions(supabase, now)]);

  return (
    <>
      <PageTitle intro={t("intro")}>{t("title")}</PageTitle>
      {sessions.length === 0 ? (
        <p className="text-pencil">{t("noSessions")} <Link href="/t/groups" className="font-semibold text-ink underline underline-offset-4">{t("toGroups")}</Link></p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sessions.map((s) => {
            const running = new Date(s.startsAt) <= now && now < new Date(s.endsAt);
            return (
              <li key={s.id}>
                <Link href={`/t/attendance/${s.id}`} className={`v2-glass flex h-full items-end justify-between gap-3 p-5 no-underline hover:border-accent ${running ? "border-2! border-accent!" : ""}`}>
                  <span className="flex min-w-0 flex-col">
                    {running && <span className="font-semibold text-accent">{t("runningNow")}</span>}
                    <span className="text-lg font-extrabold">{s.group}</span>
                    <span className="text-pencil">{format.dateTime(new Date(s.startsAt), { weekday: "long", hour: "numeric", minute: "2-digit", timeZone: s.timeZone })}</span>
                    {s.venue && <span className="text-sm text-pencil">{tc(s.venue)}</span>}
                  </span>
                  <bdi dir="ltr" className="font-display text-3xl font-extrabold">{s.present}/{s.total}</bdi>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {past.length > 0 && (
        <section aria-labelledby="past-title" className="mt-10">
          <h2 id="past-title" className="text-xl font-extrabold">{t("past")}</h2>
          <p className="text-pencil">{t("pastHint")}</p>
          <ul className="mt-3 divide-y divide-ruling border-y border-ruling">
            {past.map((s) => (
              <li key={s.id}>
                <Link href={`/t/attendance/${s.id}`} className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 py-2 no-underline hover:bg-accent/8">
                  <span className="font-semibold">{s.group}</span>
                  <span className="text-pencil">{format.dateTime(new Date(s.startsAt), { weekday: "long", day: "numeric", month: "long", timeZone: s.timeZone })}</span>
                  <span className="text-pencil">{s.marked > 0 ? t("markedCount", { count: s.marked }) : t("notMarked")}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
