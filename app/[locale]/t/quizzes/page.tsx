import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Panel } from "@/components/app/panel";
import { PageTitle, buttonClass } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { getCurriculum } from "@/lib/curriculum";
import { gradeOptions } from "@/lib/lesson-options";
import { pageTitle } from "@/lib/page-title";
import { audience, loadRoster, quizStage } from "@/lib/quiz-data";
import { allRows } from "@/lib/supabase/all-rows";
import { createClient } from "@/lib/supabase/server";
import { CreateQuizForm } from "./create-form";

export const generateMetadata = pageTitle("teacher.quizzes");

export default async function QuizzesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("teacher.quizzes");
  const tk = await getTranslations("quiz.kind");
  const format = await getFormatter();
  const supabase = await createClient();
  const now = new Date();
  const [curriculum, quizzes, { data: targets }, attempts, roster] = await Promise.all([
    getCurriculum(),
    supabase.from("quizzes").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.from("quiz_groups").select("*"),
    allRows((from, to) => supabase.from("attempts").select("quiz_id, submitted_at, to_review").order("id").range(from, to)),
    loadRoster(supabase),
  ]);
  if (quizzes.error) throw new Error(`Could not load quizzes: ${quizzes.error.message}`);
  const grades = gradeOptions(curriculum, locale);

  return (
    <>
      <PageTitle intro={t("intro")}>{t("title")}</PageTitle>
      <div className="mb-6 flex flex-wrap gap-3">
        <Panel label={t("create")} title={t("create")}><CreateQuizForm grades={grades} /></Panel>
        <Link href="/t/questions" className={buttonClass("secondary")}>{t("toBank")}</Link>
        <Link href="/t/grades" className={buttonClass("secondary")}>{t("toGrades")}</Link>
      </div>
      {quizzes.data.length === 0 && <p className="max-w-prose text-pencil">{t("empty")}</p>}
      <ul className="divide-y divide-ruling">
        {quizzes.data.map((q) => {
          const stage = quizStage(q, now);
          const papers = attempts.filter((a) => a.quiz_id === q.id);
          const waiting = papers.reduce((n, a) => n + (a.submitted_at ? a.to_review : 0), 0);
          const expected = audience(q, (targets ?? []).filter((x) => x.quiz_id === q.id).map((x) => x.group_id), roster).length;
          return (
            <li key={q.id}>
              <Link href={`/t/quizzes/${q.id}`} className="grid gap-x-6 gap-y-1 py-4 no-underline hover:text-accent sm:grid-cols-[minmax(0,1fr)_auto]">
                <span className="text-lg font-extrabold"><bdi>{q.title}</bdi></span>
                <span className={`font-semibold sm:text-end ${stage === "open" ? "text-accent" : "text-pencil"}`}>{t(`stage.${stage}`)}</span>
                <span className="flex flex-wrap gap-x-4 text-sm text-pencil">
                  <span>{tk(q.kind)}</span><span>{grades.find((g) => g.id === q.grade_level_id)?.label}</span>
                  {q.closes_at && stage !== "released" && <span>{t("closes", { date: format.dateTime(new Date(q.closes_at), { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: "Africa/Cairo" }) })}</span>}
                </span>
                {q.published_at && <span className="text-sm sm:text-end">{t("handed", { done: papers.filter((a) => a.submitted_at).length, total: Math.max(expected, papers.length) })}{waiting > 0 && <span className="ms-3 font-semibold text-margin">{t("waiting", { count: waiting })}</span>}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
