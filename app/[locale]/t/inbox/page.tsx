import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { ActionForm } from "@/components/app/action-form";
import { ConfirmAction } from "@/components/app/confirm-action";
import { Panel } from "@/components/app/panel";
import { Button, PageTitle, Textarea } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { getCurriculum } from "@/lib/curriculum";
import type { StudentQuestionRow } from "@/lib/db/types";
import { gradeOptions, lessonLabels } from "@/lib/lesson-options";
import { pageTitle } from "@/lib/page-title";
import { createClient } from "@/lib/supabase/server";
import { answerQuestion, shareAnswer, unshareAnswer } from "./actions";
import { ClosingForm } from "./closing-form";

export const generateMetadata = pageTitle("teacher.inbox");

/** What students are stuck on: unanswered first, oldest first. */
export default async function InboxPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("teacher.inbox");
  const tt = await getTranslations("titles.teacher");
  const format = await getFormatter();
  const supabase = await createClient();
  const [waiting, answered, { data: students }, curriculum] = await Promise.all([
    supabase.from("student_questions").select("*").is("answered_at", null).order("created_at"),
    supabase.from("student_questions").select("*").not("answered_at", "is", null).order("answered_at", { ascending: false }).limit(50),
    supabase.from("students").select("id, display_name"),
    getCurriculum(),
  ]);
  if (waiting.error) throw new Error(`Could not load questions: ${waiting.error.message}`);
  if (answered.error) throw new Error(`Could not load questions: ${answered.error.message}`);
  const name = new Map((students ?? []).map((s) => [s.id, s.display_name]));
  const lesson = lessonLabels(gradeOptions(curriculum, locale));
  const day = (iso: string) => format.dateTime(new Date(iso), { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Cairo" });

  const head = (q: StudentQuestionRow) => (
    <>
      <p className="flex flex-wrap items-baseline justify-between gap-x-4">
        <Link href={`/t/students/${q.student_id}`} className="font-display text-lg font-extrabold underline-offset-4 hover:underline">{name.get(q.student_id)}</Link>
        <time dateTime={q.created_at} className="text-sm text-pencil">{day(q.created_at)}</time>
      </p>
      <p className="text-sm text-pencil">{(q.lesson_id && lesson.get(q.lesson_id)) || t("general")}</p>
      <p dir="auto" className="mt-2 whitespace-pre-line text-start text-lg">{q.body}</p>
    </>
  );

  return (
    <>
      <PageTitle intro={t("intro")}>{tt("inbox")}</PageTitle>
      <h2 className="text-lg font-extrabold">{t("waiting", { count: waiting.data.length })}</h2>
      {waiting.data.length === 0 && <p className="mt-1 max-w-prose text-pencil">{t("empty")}</p>}
      <ol className="mt-4 flex max-w-3xl flex-col gap-4">
        {waiting.data.map((q) => (
          <li key={q.id} className="v2-glass p-5">
            {head(q)}
            <ActionForm action={answerQuestion} done={t("sent")} className="mt-4 flex flex-col gap-3">
              <input type="hidden" name="id" value={q.id} />
              <label className="font-semibold">{t("answer")}<Textarea name="answer" dir="auto" required maxLength={2000} className="mt-1 font-normal" /></label>
              <Button type="submit" className="self-start">{t("send")}</Button>
            </ActionForm>
          </li>
        ))}
      </ol>

      {answered.data.length > 0 && <h2 className="mt-10 text-lg font-extrabold">{t("answered")}</h2>}
      <ol className="mt-3 max-w-3xl divide-y divide-ink/10">
        {answered.data.map((q) => (
          <li key={q.id} className="py-5">
            {head(q)}
            <p dir="auto" className="mt-2 whitespace-pre-line rounded-2xl bg-ink/6 p-4 text-start">{q.answer}</p>
            {!q.seen_at && <p className="mt-2 text-sm text-pencil">{t("notSeen")}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {q.shared_id ? (
                <>
                  <span className="font-semibold text-accent">{t("isShared")}</span>
                  <ConfirmAction action={unshareAnswer} fields={{ id: q.shared_id }} label={t("unshare")} title={t("unshareTitle")} body={t("unshareBody")} confirm={t("unshare")} done={t("unshared")} />
                </>
              ) : (
                <Panel label={t("share")} title={t("shareTitle")} variant="secondary">
                  <ClosingForm action={shareAnswer} done={t("shared")} className="flex flex-col gap-4">
                    <input type="hidden" name="id" value={q.id} />
                    <p className="text-pencil">{t("shareHint")}</p>
                    <label className="font-semibold">{t("question")}<Textarea name="question" dir="auto" required maxLength={1000} defaultValue={q.body} className="mt-1 font-normal" /></label>
                    <label className="font-semibold">{t("answer")}<Textarea name="answer" dir="auto" required maxLength={2000} defaultValue={q.answer ?? ""} className="mt-1 font-normal" /></label>
                    <Button type="submit">{t("shareConfirm")}</Button>
                  </ClosingForm>
                </Panel>
              )}
              <Panel label={t("edit")} title={t("edit")} variant="secondary">
                <ClosingForm action={answerQuestion} done={t("saved")} className="flex flex-col gap-4">
                  <input type="hidden" name="id" value={q.id} />
                  <label className="font-semibold">{t("answer")}<Textarea name="answer" dir="auto" required maxLength={2000} defaultValue={q.answer ?? ""} className="mt-1 font-normal" /></label>
                  <Button type="submit">{t("send")}</Button>
                </ClosingForm>
              </Panel>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}
