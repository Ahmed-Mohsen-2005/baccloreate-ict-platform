import { getTranslations, setRequestLocale } from "next-intl/server";
import { ConfirmAction } from "@/components/app/confirm-action";
import { Panel } from "@/components/app/panel";
import { LessonSelect } from "@/components/practice/lesson-select";
import { Button, Input, PageTitle, buttonClass } from "@/components/ui";
import { getCurriculum, getTopics } from "@/lib/curriculum";
import { gradeOptions, lessonLabels } from "@/lib/lesson-options";
import { pageTitle } from "@/lib/page-title";
import { readKey, readOptions } from "@/lib/questions";
import { matchesSearch } from "@/lib/search";
import { allRows } from "@/lib/supabase/all-rows";
import { createClient } from "@/lib/supabase/server";
import { archiveQuestion, deleteTerm } from "./actions";
import { ImportForm } from "./import-form";
import { QuestionForm } from "./question-form";
import { TermsForm } from "./terms-form";

export const generateMetadata = pageTitle("teacher.questions");
const SHOWN = 100;

export default async function QuestionsPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ lesson?: string; q?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { lesson = "", q = "" } = await searchParams;
  const t = await getTranslations("teacher.questions");
  const tc = await getTranslations("common");
  const supabase = await createClient();
  const [curriculum, topics, { data: styles }, counts] = await Promise.all([
    getCurriculum(), getTopics(), supabase.from("question_styles").select("*").order("position"),
    allRows((from, to) => supabase.from("questions").select("id, lesson_id, stem").is("archived_at", null).order("created_at", { ascending: false }).order("id").range(from, to)),
  ]);
  const grades = gradeOptions(curriculum, locale);
  const labels = lessonLabels(grades);
  const lessonId = labels.has(lesson) ? lesson : undefined;
  const matches = counts.filter((x) => (!lessonId || x.lesson_id === lessonId) && (!q.trim() || matchesSearch(q, [x.stem])));
  const [{ data: rows }, { data: terms }] = await Promise.all([
    supabase.from("questions").select("*").in("id", matches.slice(0, SHOWN).map((x) => x.id)).order("created_at", { ascending: false }),
    lessonId ? supabase.from("terms").select("*").eq("lesson_id", lessonId).order("term_en") : supabase.from("terms").select("*").order("term_en").limit(SHOWN),
  ]);
  const topicOptions = topics.map((x) => ({ id: x.id, lesson_id: x.lesson_id, label: (locale === "ar" && x.title_ar) || x.title_en }));

  const styleOptions = (styles ?? []).map((x) => ({ id: x.id, label: (locale === "ar" && x.label_ar) || x.label_en }));
  const styleLabel = new Map(styleOptions.map((x) => [x.id, x.label]));

  return (
    <>
      <PageTitle intro={t("intro")}>{t("title")}</PageTitle>
      <div className="mb-6 flex flex-wrap gap-3">
        <Panel label={t("import.open")} title={t("import.open")}><ImportForm grades={grades} /></Panel>
        <Panel label={t("add")} title={t("add")} variant="secondary"><QuestionForm grades={grades} topics={topicOptions} styles={styleOptions} lessonId={lessonId} /></Panel>
        <Panel label={t("terms.add")} title={t("terms.add")} variant="secondary"><TermsForm grades={grades} lessonId={lessonId} /></Panel>
      </div>

      <form className="mb-4 grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]" role="search">
        <LessonSelect name="lesson" aria-label={t("lesson")} grades={grades} empty={t("allLessons")} defaultValue={lessonId ?? ""} />
        <Input name="q" type="search" dir="auto" aria-label={t("search")} placeholder={t("search")} defaultValue={q} />
        <Button type="submit" variant="secondary">{tc("search")}</Button>
      </form>

      <section aria-labelledby="bank-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="bank-title" className="text-lg font-extrabold">{t("count", { count: matches.length })}</h2>
          {matches.length > 0 && <a href={`/api/export/questions${lessonId ? `?lesson=${lessonId}` : ""}`} className={buttonClass("quiet")}>{t("export")}</a>}
        </div>
        {matches.length === 0 && <p className="text-pencil">{t(counts.length ? "noMatch" : "empty")}</p>}
        <ul className="mt-2 divide-y divide-ruling">
          {(rows ?? []).map((row) => {
            const question = { ...row, options: readOptions(row.options), answer: readKey(row.answer) };
            return (
              <li key={row.id} className="py-4">
                <p className="flex flex-wrap gap-x-4 text-sm text-pencil"><span>{labels.get(row.lesson_id)}</span><span>{t(`types.${row.type}`)}</span><span>{t(`levels.${row.difficulty as 1 | 2 | 3}`)}</span>{row.style_id && <bdi>{styleLabel.get(row.style_id)}</bdi>}{!row.practice && <span>{t("examOnly")}</span>}</p>
                <p dir="auto" className="mt-1 whitespace-pre-line text-start font-semibold">{row.stem}</p>
                <details>
                  <summary className="inline-flex min-h-11 cursor-pointer items-center underline underline-offset-4">{t("showAnswer")}</summary>
                  <div dir={row.edition === "ar" ? "rtl" : "ltr"} className="unit-rule domain-cipher ps-4 text-start">
                    {question.options.length > 0 && <ol className="list-decimal ps-5">{question.options.map((o, i) => <li key={i} className={question.answer.correct?.includes(i) ? "font-extrabold text-accent" : ""}>{o}{question.answer.correct?.includes(i) && <span className="sr-only"> {t("right")}</span>}</li>)}</ol>}
                    {question.answer.accept && <p className="font-extrabold text-accent">{question.answer.accept.join(" | ")}</p>}
                    {row.explanation && <p className="mt-2 whitespace-pre-line text-pencil">{row.explanation}</p>}
                  </div>
                </details>
                <div className="flex items-center gap-2">
                  <Panel label={tc("edit")} title={t("editTitle")} variant="secondary"><QuestionForm grades={grades} topics={topicOptions} styles={styleOptions} question={question} /></Panel>
                  <ConfirmAction action={archiveQuestion} fields={{ id: row.id }} label={t("remove")} title={t("removeTitle")} body={t("removeBody")} confirm={t("remove")} done={t("removed")} />
                </div>
              </li>
            );
          })}
        </ul>
        {matches.length > SHOWN && <p className="text-pencil">{t("more", { count: SHOWN })}</p>}
      </section>

      <section aria-labelledby="terms-title" className="mt-10">
        <h2 id="terms-title" className="text-lg font-extrabold">{t("terms.title")}</h2>
        {(terms ?? []).length === 0 ? <p className="text-pencil">{t("terms.empty")}</p> : (
          <ul className="mt-2 grid gap-x-8 md:grid-cols-2">
            {(terms ?? []).map((x) => (
              <li key={x.id} className="flex items-start justify-between gap-3 border-t border-ruling py-2">
                <div className="min-w-0"><p className="font-semibold"><bdi>{x.term_en}</bdi>{x.term_ar && <> = <bdi>{x.term_ar}</bdi></>}</p><p dir="auto" className="text-start text-sm text-pencil">{x.definition_en ?? x.definition_ar}</p></div>
                <ConfirmAction action={deleteTerm} fields={{ id: x.id }} label={tc("delete")} ariaLabel={t("terms.deleteNamed", { term: x.term_en })} title={t("terms.deleteNamed", { term: x.term_en })} body={t("terms.deleteBody")} confirm={tc("delete")} done={tc("deleted")} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
