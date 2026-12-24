import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { ActionForm } from "@/components/app/action-form";
import { PaperReview } from "@/components/practice/paper-review";
import { Link } from "@/i18n/navigation";
import { requireRole } from "@/lib/auth/viewer";
import { pageTitle } from "@/lib/page-title";
import { loadPaper, loadQuizzes } from "@/lib/practice-data";
import { createClient } from "@/lib/supabase/server";
import { startQuiz } from "../../practice/actions";
import { QuizClient } from "./run-client";

export const generateMetadata = pageTitle("student.quiz");

export default async function StudentQuiz({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const viewer = await requireRole("student", locale);
  const owner = viewer.subjectId ?? "";
  const t = await getTranslations("quiz.page");
  const tl = await getTranslations("quiz.list");
  const format = await getFormatter();
  const supabase = await createClient();
  const quiz = (await loadQuizzes(supabase, owner)).find((q) => q.id === id);
  if (!quiz) notFound();
  const paper = quiz.state === "started" || quiz.state === "waiting" || quiz.state === "released" ? await loadPaper(supabase, id) : null;
  if (paper?.state === "open") return <QuizClient quizId={id} owner={owner} title={quiz.title} questions={paper.questions} now={paper.now} deadlineAt={paper.deadlineAt} />;
  if (paper?.state === "released") return <PaperReview title={quiz.title} score={paper.score ?? 0} max={paper.maxScore ?? 0} questions={paper.questions} notebookHref="/s/mistakes" />;

  const when = (iso: string) => format.dateTime(new Date(iso), { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: "Africa/Cairo" });
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-start gap-5 pt-4">
      <h1 className="text-3xl font-extrabold sm:text-4xl"><bdi>{quiz.title}</bdi></h1>
      {paper?.state === "waiting" && <><p className="text-xl font-extrabold text-accent">{t("handedIn")}</p><p className="text-lg">{t("waitBody")}</p></>}
      {quiz.state === "missed" && <p className="text-lg">{t("missed")}</p>}
      {quiz.state === "upcoming" && <p className="text-lg">{tl("opens", { date: when(quiz.opens_at) })}</p>}
      {quiz.state === "open" && (
        <>
          <ul className="flex list-disc flex-col gap-2 ps-5 text-lg">
            <li>{tl("questions", { count: quiz.questions })}</li>
            <li>{quiz.duration_minutes ? t("timeRule", { count: quiz.duration_minutes }) : t("noTimeRule")}</li>
            {quiz.closes_at && <li>{t("closeRule", { date: when(quiz.closes_at) })}</li>}
            <li>{t("saveRule")}</li>
            <li>{t("resultRule")}</li>
          </ul>
          <ActionForm action={startQuiz} done={t("started")} className="w-full"><input type="hidden" name="id" value={id} /><button type="submit" className="v2-cta w-full sm:w-auto">{t("start")}</button></ActionForm>
        </>
      )}
      {quiz.state !== "open" && <Link href="/s/quizzes" className="v2-cta v2-ghost">{t("back")}</Link>}
    </div>
  );
}
