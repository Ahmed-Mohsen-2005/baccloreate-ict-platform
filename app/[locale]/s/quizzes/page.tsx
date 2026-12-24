import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireRole } from "@/lib/auth/viewer";
import type { StudentQuizRow } from "@/lib/db/types";
import { pageTitle } from "@/lib/page-title";
import { loadQuizzes } from "@/lib/practice-data";
import { tidy } from "@/lib/questions";
import { createClient } from "@/lib/supabase/server";

export const generateMetadata = pageTitle("student.quizzes");

export default async function StudentQuizzes({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewer = await requireRole("student", locale);
  const t = await getTranslations("quiz.list");
  const tk = await getTranslations("quiz.kind");
  const format = await getFormatter();
  const quizzes = await loadQuizzes(await createClient(), viewer.subjectId ?? "");
  const now = quizzes.filter((q) => ["started", "open", "upcoming"].includes(q.state));
  const past = quizzes.filter((q) => !now.includes(q));
  const when = (iso: string) => format.dateTime(new Date(iso), { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: "Africa/Cairo" });
  const status = (q: StudentQuizRow) =>
    q.state === "released" ? <bdi dir="ltr" className="font-display text-2xl font-extrabold tabular-nums">{tidy(q.score)} / {tidy(q.max_score)}</bdi>
      : <span className={`font-semibold ${q.state === "missed" ? "text-margin" : q.state === "started" ? "text-accent" : "text-pencil"}`}>{t(q.state)}</span>;
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-extrabold sm:text-4xl">{t("title")}</h1>
      {quizzes.length === 0 && <p className="mt-3 text-lg text-pencil">{t("empty")}</p>}
      <ul className="mt-6 flex flex-col gap-4">
        {now.map((q) => (
          <li key={q.id} className="v2-glass p-6">
            <p className="text-pencil">{tk(q.kind)}</p>
            <h2 className="text-xl font-extrabold"><bdi>{q.title}</bdi></h2>
            <p className="mt-1 flex flex-wrap gap-x-5"><span>{t("questions", { count: q.questions })}</span><span>{q.duration_minutes ? t("minutes", { count: q.duration_minutes }) : t("noLimit")}</span>{q.closes_at && q.state !== "upcoming" && <span className="font-semibold">{t("closes", { date: when(q.closes_at) })}</span>}</p>
            {q.state === "upcoming" ? <p className="mt-3 font-semibold text-accent">{t("opens", { date: when(q.opens_at) })}</p> : <Link href={`/s/quizzes/${q.id}`} className="v2-cta mt-4 w-full sm:w-auto">{t(q.state === "started" ? "continue" : "open_")}</Link>}
          </li>
        ))}
      </ul>
      {past.length > 0 && (
        <section aria-labelledby="past" className="mt-10">
          <h2 id="past" className="text-xl font-extrabold">{t("past")}</h2>
          <ul className="divide-y divide-ink/10">
            {past.map((q) => {
              const row = <><span className="min-w-0"><span className="block text-pencil">{tk(q.kind)}</span><bdi className="font-semibold">{q.title}</bdi></span><span className="shrink-0">{status(q)}</span></>;
              return <li key={q.id}>{q.state === "released" ? <Link href={`/s/quizzes/${q.id}`} className="flex items-center justify-between gap-4 py-4 no-underline hover:text-accent">{row}</Link> : <div className="flex items-center justify-between gap-4 py-4">{row}</div>}</li>;
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
