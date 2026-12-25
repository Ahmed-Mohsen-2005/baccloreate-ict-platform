import { getTranslations, setRequestLocale } from "next-intl/server";
import { ActionForm } from "@/components/app/action-form";
import { MyQuestions } from "@/components/app/questions";
import { RunOnce } from "@/components/app/run-once";
import { LessonSelect } from "@/components/practice/lesson-select";
import { Button, PageTitle, Textarea } from "@/components/ui";
import { requireRole } from "@/lib/auth/viewer";
import { getCurriculum } from "@/lib/curriculum";
import { gradeOptions, lessonLabels } from "@/lib/lesson-options";
import { pageTitle } from "@/lib/page-title";
import { createClient } from "@/lib/supabase/server";
import { askQuestion, seeAnswers } from "./actions";

export const generateMetadata = pageTitle("student.ask");

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ lesson?: string }> };

/** A private question to the teachers. */
export default async function AskPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewer = await requireRole("student", locale);
  const t = await getTranslations("ask");
  const supabase = await createClient();
  const [{ data: student }, questions, curriculum] = await Promise.all([
    supabase.from("students").select("grade_level_id, edition").eq("id", viewer.subjectId ?? "").maybeSingle(),
    supabase.from("student_questions").select("*").order("created_at", { ascending: false }).limit(50),
    getCurriculum(),
  ]);
  if (questions.error) throw new Error(`Could not load questions: ${questions.error.message}`);
  // Titles follow the student's book edition, as on the map.
  const grades = gradeOptions(curriculum.filter((g) => g.id === student?.grade_level_id), student?.edition ?? "en");
  const label = lessonLabels(grades);
  const { lesson = "" } = await searchParams;

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle intro={t("intro")}>{t("title")}</PageTitle>
      <ActionForm action={askQuestion} done={t("sent")} resetOnDone className="flex flex-col gap-4">
        <label className="text-lg font-semibold">{t("label")}<Textarea name="body" dir="auto" required maxLength={1000} placeholder={t("placeholder")} className="mt-1 font-normal" /></label>
        <label className="font-semibold">{t("lesson")}<LessonSelect name="lesson" grades={grades} empty={t("noLesson")} defaultValue={label.has(lesson) ? lesson : ""} className="mt-1 font-normal" /></label>
        <Button type="submit" className="sm:self-start">{t("send")}</Button>
      </ActionForm>
      <h2 className="mt-10 text-xl font-extrabold">{t("mine")}</h2>
      <MyQuestions items={questions.data.map((q) => ({ id: q.id, body: q.body, lesson: (q.lesson_id && label.get(q.lesson_id)) || null, at: q.created_at, answer: q.answer, unseen: Boolean(q.answered_at && !q.seen_at) }))} />
      {questions.data.some((q) => q.answered_at && !q.seen_at) && <RunOnce action={seeAnswers} />}
    </div>
  );
}
