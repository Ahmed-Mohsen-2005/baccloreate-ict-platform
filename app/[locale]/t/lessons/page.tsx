import { getTranslations, setRequestLocale } from "next-intl/server";
import { LessonCode } from "@/components/lesson-code";
import { LocalizedTitle } from "@/components/localized-title";
import { PageTitle, buttonClass } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { localTitle } from "@/lib/curriculum";
import { domainClass } from "@/lib/db/domain";
import { pageTitle } from "@/lib/page-title";
import { createClient } from "@/lib/supabase/server";
import { stageOf, writtenLessons } from "./load";
import { PublishLesson } from "./publish";

export const generateMetadata = pageTitle("teacher.lessons");

/** The interactive lessons: read them, publish them, see who finished. */
export default async function LessonsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("teacher.lessons");
  const supabase = await createClient();
  const [lessons, published, runs, students] = await Promise.all([
    writtenLessons(),
    supabase.from("interactive_lessons").select("lesson_id, version"),
    supabase.from("lesson_runs").select("student_id, lesson_id, best, total"),
    supabase.from("students").select("id, display_name, grade_level_id").eq("status", "active").is("deleted_at", null).order("display_name"),
  ]);
  if (published.error || runs.error) {
    console.error("[lessons] list:", (published.error ?? runs.error)?.message);
    return <><PageTitle>{t("title")}</PageTitle><p role="alert" className="max-w-prose text-lg">{t("needsSetup")}</p></>;
  }
  return (
    <>
      <PageTitle intro={t("intro")}>{t("title")}</PageTitle>
      <ul className="divide-y divide-ruling">
        {lessons.map(({ content, version, grade, unit, lesson }) => {
          const stage = stageOf(version, published.data.find((p) => p.lesson_id === lesson.id));
          const audience = (students.data ?? []).filter((s) => s.grade_level_id === grade.id);
          const done = audience.flatMap((s) => { const r = runs.data.find((x) => x.lesson_id === lesson.id && x.student_id === s.id); return r ? [{ ...r, name: s.display_name }] : []; });
          return (
            <li key={lesson.id} className={`${domainClass(lesson.domain ?? unit.domain)} grid items-start gap-x-8 gap-y-3 py-5 sm:grid-cols-[minmax(0,1fr)_auto]`}>
              <div className="min-w-0">
                <h2 className="flex flex-wrap items-baseline gap-x-4 text-lg font-extrabold"><LessonCode code={content.code} size="lg" /><LocalizedTitle {...localTitle(lesson, locale)} /></h2>
                <p className={`mt-1 font-semibold ${stage === "live" ? "text-accent" : stage === "changed" ? "text-margin" : "text-pencil"}`}>{t(`stage.${stage}`)}</p>
                {(stage === "live" || done.length > 0) && (
                  <details className="mt-1">
                    <summary className="min-h-11 cursor-pointer content-center">{t("finished", { done: done.length, total: audience.length })}</summary>
                    <ul className="mt-1">
                      {done.map((r) => <li key={r.student_id} className="flex justify-between gap-6 py-1"><bdi>{r.name}</bdi><span>{t("score", { right: r.best, total: r.total })}</span></li>)}
                      {audience.filter((s) => !done.some((d) => d.student_id === s.id)).map((s) => <li key={s.id} className="flex justify-between gap-6 py-1 text-pencil"><bdi>{s.display_name}</bdi><span>{t("notYet")}</span></li>)}
                    </ul>
                  </details>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/t/lessons/${lesson.id}`} className={buttonClass("secondary")}>{t("preview")}</Link>
                <PublishLesson id={lesson.id} version={version} code={content.code} stage={stage} />
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
