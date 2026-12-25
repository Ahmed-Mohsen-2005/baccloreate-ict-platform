import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { z } from "zod";
import { ActionForm } from "@/components/app/action-form";
import { ConfirmAction } from "@/components/app/confirm-action";
import { Panel } from "@/components/app/panel";
import { QuizResults, type ResultRow } from "@/components/practice/quiz-results";
import { Button, Input, Notice, PageTitle, buttonClass } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { getCurriculum } from "@/lib/curriculum";
import { gradeOptions } from "@/lib/lesson-options";
import { pageTitle } from "@/lib/page-title";
import { questionStats, tidy } from "@/lib/questions";
import { audience, loadRoster, quizStage } from "@/lib/quiz-data";
import { allRows } from "@/lib/supabase/all-rows";
import { createClient } from "@/lib/supabase/server";
import { deleteQuiz, gradeAnswer, publishQuiz, releaseQuiz } from "../actions";
import { QuestionPicker } from "./question-picker";
import { QuizSettings } from "./settings-form";

export const generateMetadata = pageTitle("teacher.quiz");

export default async function QuizPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  if (!z.uuid().safeParse(id).success) notFound();
  const t = await getTranslations("teacher.quizzes");
  const tk = await getTranslations("quiz.kind");
  const format = await getFormatter();
  const supabase = await createClient();
  const now = new Date();

  const { data: quiz } = await supabase.from("quizzes").select("*").eq("id", id).maybeSingle();
  if (!quiz) notFound();
  // Papers whose time ran out while the phone was closed are handed in before anything is counted.
  if (quiz.published_at) {
    const { error } = await supabase.rpc("collect_quiz", { p_quiz: id });
    if (error) console.error("[quizzes] collect:", error.message);
  }
  const [curriculum, { data: targets }, { data: groups }, { data: items }, attempts, roster] = await Promise.all([
    getCurriculum(),
    supabase.from("quiz_groups").select("group_id").eq("quiz_id", id),
    supabase.from("groups").select("id, name").eq("grade_level_id", quiz.grade_level_id).is("archived_at", null).order("name"),
    supabase.from("quiz_questions").select("*").eq("quiz_id", id).order("position"),
    allRows((from, to) => supabase.from("attempts").select("*").eq("quiz_id", id).order("id").range(from, to)),
    loadRoster(supabase),
  ]);
  const grades = gradeOptions(curriculum, locale).filter((g) => g.id === quiz.grade_level_id);
  const lessonIds = grades.flatMap((g) => g.units.flatMap((u) => u.lessons.map((l) => l.id)));
  const chosen = (targets ?? []).map((x) => x.group_id);
  const stage = quizStage(quiz, now);
  const editable = attempts.length === 0;
  const points = (items ?? []).reduce((n, x) => n + Number(x.points), 0);
  const when = (iso: string) => format.dateTime(new Date(iso), { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: "Africa/Cairo" });

  const settings = <QuizSettings quiz={quiz} groups={groups ?? []} chosen={chosen} bothEditions={(grades[0]?.editions.length ?? 0) > 1} />;
  const remove = editable && <ConfirmAction action={deleteQuiz} fields={{ id }} label={t("delete")} title={t("deleteTitle")} body={t("deleteBody")} confirm={t("delete")} done={t("deleted")} href="/t/quizzes" />;
  const header = (
    <>
      <Link href="/t/quizzes" className="inline-block py-2 text-pencil underline underline-offset-4">{t("back")}</Link>
      <PageTitle intro={<span className="flex flex-wrap gap-x-5"><span className="font-semibold text-ink">{t(`stage.${stage}`)}</span><span>{tk(quiz.kind)}</span><span>{t("size", { count: items?.length ?? 0, points: tidy(points) })}</span>{quiz.closes_at && stage !== "released" && <span>{t("closes", { date: when(quiz.closes_at) })}</span>}</span>}><bdi>{quiz.title}</bdi></PageTitle>
    </>
  );

  if (editable && stage !== "released") {
    const [bank, used] = await Promise.all([
      lessonIds.length === 0 ? [] : allRows((from, to) => supabase.from("questions").select("id, stem, type, lesson_id, difficulty, edition, archived_at").in("lesson_id", lessonIds).order("created_at").order("id").range(from, to)),
      allRows((from, to) => supabase.from("quiz_questions").select("question_id, quiz_id").neq("quiz_id", id).order("quiz_id").order("question_id").range(from, to)),
    ]);
    const usedIds = new Set(used.map((x) => x.question_id));
    const inQuiz = new Set((items ?? []).map((x) => x.question_id));
    const questions = bank.filter((q) => inQuiz.has(q.id) || (!q.archived_at && (!quiz.edition || q.edition === quiz.edition))).map((q) => ({ ...q, used: usedIds.has(q.id) }));
    return (
      <>
        {header}
        <div className="mb-8 flex flex-wrap items-center gap-3">
          {stage !== "draft" && <Notice>{t("liveNotice")}</Notice>}
          {remove}
        </div>
        {bank.length === 0 && <div className="mb-6"><Notice>{t("bankEmpty")} <Link href="/t/questions" className="font-semibold underline">{t("toBank")}</Link></Notice></div>}
        <details open className="mb-10 rounded-[var(--radius-sheet)] border border-ruling bg-surface p-4 sm:p-6">
          <summary className="min-h-11 cursor-pointer text-lg font-extrabold">{t("settings")}</summary>
          <div className="mt-3">{settings}</div>
        </details>
        <QuestionPicker quizId={id} grades={grades} questions={questions} initial={(items ?? []).map((x) => ({ id: x.question_id, points: Number(x.points) }))}
          publish={stage === "draft" && <ConfirmAction action={publishQuiz} fields={{ id }} variant="primary" label={t("publish")} title={t("publishTitle")} body={`${t("publishBody", { students: audience(quiz, chosen, roster).length, questions: items?.length ?? 0 })} ${t("publishSaved", { minutes: quiz.duration_minutes ?? 0, opens: when(quiz.opens_at) })} ${quiz.closes_at ? t("closes", { date: when(quiz.closes_at) }) : t("neverCloses")}`} confirm={t("publish")} done={t("published")} />} />
      </>
    );
  }

  const questionIds = (items ?? []).map((x) => x.question_id);
  const [{ data: questions }, answers, { data: everyone }] = await Promise.all([
    supabase.from("questions").select("id, stem, type, explanation, edition").in("id", questionIds),
    allRows((from, to) => supabase.from("attempt_answers").select("*").in("question_id", questionIds).order("id").range(from, to)),
    // A paper stays visible even if its student has left since.
    supabase.from("students").select("id, display_name").in("id", attempts.map((a) => a.student_id)),
  ]);
  const byQuestion = new Map((questions ?? []).map((q) => [q.id, q]));
  const byAttempt = new Map(attempts.map((a) => [a.id, a]));
  const papers = answers.filter((x) => byAttempt.get(x.attempt_id)?.submitted_at);
  const attemptOf = new Map(attempts.map((a) => [a.student_id, a]));
  const names = new Map([...audience(quiz, chosen, roster), ...(everyone ?? [])].map((s) => [s.id, s.display_name]));
  const rows: ResultRow[] = [...names].map(([studentId, name]) => {
    const a = attemptOf.get(studentId);
    return { id: studentId, name, status: a?.submitted_at ? "done" : a ? "working" : "notStarted", score: a?.score ?? null, max: a?.max_score ?? null, toReview: a?.to_review ?? 0, submittedAt: a?.submitted_at ?? null };
  });
  const hard = [...questionStats(papers)].filter(([, s]) => s.right < s.total).sort((a, b) => a[1].right / a[1].total - b[1].right / b[1].total).slice(0, 5).map(([qid, s]) => ({ id: qid, stem: byQuestion.get(qid)?.stem ?? "", ...s }));
  const written = papers.filter((x) => byQuestion.get(x.question_id)?.type === "open" && x.response);
  const toGrade = written.filter((x) => x.points === null);
  const graded = written.filter((x) => x.points !== null);
  const working = rows.filter((r) => r.status === "working").length;

  const review = (list: typeof written) => (
    <ul className="flex flex-col gap-4">
      {list.map((x) => {
        const q = byQuestion.get(x.question_id);
        const dir = q?.edition === "ar" ? "rtl" : "ltr";
        return (
          <li key={x.id} className="rounded-[var(--radius-sheet)] border border-ruling bg-surface p-4 sm:p-5">
            <p className="font-semibold">{names.get(byAttempt.get(x.attempt_id)!.student_id)}</p>
            <p dir={dir} className="mt-1 text-start text-pencil">{q?.stem}</p>
            <p dir="auto" className="mt-3 whitespace-pre-line text-start text-lg">{(x.response as { text?: string } | null)?.text}</p>
            {q?.explanation && <details className="mt-2"><summary className="min-h-11 cursor-pointer py-2 underline underline-offset-4">{t("model")}</summary><p dir={dir} className="whitespace-pre-line text-start text-pencil">{q.explanation}</p></details>}
            <ActionForm action={gradeAnswer} className="mt-3 grid items-end gap-3 sm:grid-cols-[8rem_minmax(0,1fr)_auto]">
              <input type="hidden" name="id" value={x.id} />
              <label className="font-semibold">{t("mark", { max: tidy(x.max_points) })}<Input name="points" type="number" inputMode="decimal" required min={0} max={Number(x.max_points)} step={0.25} defaultValue={x.points ?? ""} /></label>
              <label className="font-semibold">{t("note")}<Input name="note" dir="auto" maxLength={500} defaultValue={x.note ?? ""} /></label>
              <Button type="submit" variant="secondary">{t("saveMark")}</Button>
            </ActionForm>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      {header}
      <div className="mb-8 flex flex-wrap items-center gap-3">
        {stage !== "released" && toGrade.length === 0 && (
          <ConfirmAction action={releaseQuiz} fields={{ id }} variant="primary" label={t("release")} title={t("releaseTitle")} body={t(working ? "releaseBodyWorking" : "releaseBody", { count: working })} confirm={t("release")} done={t("released")} />
        )}
        {stage !== "released" && <Panel label={t("settings")} title={t("settings")} variant="secondary">{settings}</Panel>}
        <a href={`/api/export/grades?quiz=${id}&lang=${locale}`} className={buttonClass("quiet")}>{t("exportOne")}</a>
      </div>
      {stage === "released" && <div className="mb-6"><Notice tone="success">{t("releasedOn", { date: when(quiz.results_released_at!) })}</Notice></div>}
      {toGrade.length > 0 && (
        <section aria-labelledby="to-grade" className="mb-10">
          <h2 id="to-grade" className="text-lg font-extrabold">{t("toGrade", { count: toGrade.length })}</h2>
          <p className="mb-3 text-pencil">{t("toGradeHint")}</p>
          {review(toGrade)}
        </section>
      )}
      <QuizResults rows={rows} hard={hard} studentHref="/t/students/" />
      {graded.length > 0 && <details className="mt-10"><summary className="min-h-11 cursor-pointer text-lg font-extrabold">{t("graded", { count: graded.length })}</summary><div className="mt-3">{review(graded)}</div></details>}
    </>
  );
}
