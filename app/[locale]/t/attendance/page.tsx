import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { PageTitle } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { loadTodaySessions } from "@/lib/today-sessions";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("teacher.attendance");

/** Today's sessions with live attendance counts. */
export default async function AttendancePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("teacher.attendance");
  const tc = await getTranslations("common");
  const format = await getFormatter();
  const sessions = await loadTodaySessions(await createClient(), new Date());

  return (
    <>
      <PageTitle intro={t("intro")}>{t("title")}</PageTitle>
      {sessions.length === 0 ? (
        <p className="text-pencil">{t("noSessions")}</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sessions.map((s) => (
            <li key={s.id}>
              <Link href={`/t/attendance/${s.id}`} className="v2-glass flex h-full items-end justify-between gap-3 p-5 no-underline hover:border-accent">
                <span className="flex flex-col">
                  <span className="text-lg font-extrabold">{s.group}</span>
                  <span className="text-pencil">{format.dateTime(new Date(s.startsAt), { weekday: "long", hour: "numeric", minute: "2-digit", timeZone: s.timeZone })}</span>
                  {s.venue && <span className="text-sm text-pencil">{tc(s.venue)}</span>}
                </span>
                <bdi dir="ltr" className="font-display text-3xl font-extrabold">{s.present}/{s.total}</bdi>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
