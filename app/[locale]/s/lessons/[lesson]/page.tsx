import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { KeepOffline } from "@/components/app/install";
import { SharedAnswers } from "@/components/app/questions";
import { LessonHeader } from "@/components/lesson-header";
import { Link } from "@/i18n/navigation";
import { requireRole } from "@/lib/auth/viewer";
import { getCurriculum, localTitle } from "@/lib/curriculum";
import { domainClass } from "@/lib/db/domain";
import { publishedLesson } from "@/lib/lessons-data";
import { loadProgress } from "@/lib/practice-data";
import { createClient } from "@/lib/supabase/server";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("student.lesson");

/** A lesson: its materials (RLS shows only what is released and meant for this student). */
export default async function LessonPage({ params }: { params: Promise<{ locale: string; lesson: string }> }) {
  const { locale, lesson: lessonId } = await params;
  setRequestLocale(locale);
  const viewer = await requireRole("student", locale);
  const t = await getTranslations("materials");
  const tc = await getTranslations("common");
  const supabase = await createClient();

  const { data: student } = await supabase.from("students").select("grade_level_id, edition").eq("id", viewer.subjectId ?? "").maybeSingle();
  const curriculum = await getCurriculum();
  const grade = curriculum.find((g) => g.id === student?.grade_level_id);
  const unit = grade?.units.find((u) => u.lessons.some((l) => l.id === lessonId));
  const lesson = unit?.lessons.find((l) => l.id === lessonId);
  if (!student || !grade || !unit || !lesson) notFound();

  const tp = await getTranslations("practice");
  const tl = await getTranslations("play");
  const ta = await getTranslations("ask");
  const [{ data: materials }, { count: terms }, progress, interactive, { data: shared }] = await Promise.all([
    supabase.from("materials").select("id, title, kind, body").eq("lesson_id", lesson.id).order("created_at"),
    supabase.from("terms").select("id", { count: "exact", head: true }).eq("lesson_id", lesson.id),
    loadProgress(supabase, viewer.subjectId ?? ""),
    publishedLesson(supabase, grade.code, lesson),
    supabase.from("shared_answers").select("id, question, answer").eq("lesson_id", lesson.id).order("created_at"),
  ]);
  const mine = progress.get(lesson.id);
  const titleLocale = student.edition === "ar" ? "ar" : "en";
  const domain = lesson.domain ?? unit.domain;
  const page = student.edition === "ar" ? (lesson.page_ar ?? lesson.page_en) : lesson.page_en;

  return (
    <div className={domainClass(domain)}>
      <KeepOffline />
      <Link href="/s/map" className="inline-flex min-h-11 items-center text-sm text-pencil underline underline-offset-4">
        {t("back")}
      </Link>
      <LessonHeader domain={domain} code={lesson.code} title={localTitle(lesson, titleLocale)} mastery={mine ? mine.known / mine.total : 0} page={page ? tc("page", { page }) : null} />

      {interactive && (
        <section aria-labelledby="play-title" className="mt-6 rounded-3xl bg-accent p-6 text-paper">
          <h2 id="play-title" className="text-2xl font-extrabold">{tl("card")}</h2>
          <p className="mt-1">{interactive.run ? tl("cardDone", { right: interactive.run.best, total: interactive.run.total }) : tl("cardBody", { minutes: interactive.content.minutes })}</p>
          <Link href={`/s/lessons/${lesson.id}/play`} className="mt-4 inline-flex min-h-14 w-full items-center justify-center rounded-[18px] bg-paper px-7 text-lg font-semibold text-ink no-underline sm:w-auto">{tl(interactive.run ? "again" : "open")}</Link>
        </section>
      )}

      {(mine || terms) ? (
        <section aria-labelledby="practice-title" className="mt-8">
          <h2 id="practice-title" className="text-xl font-extrabold">{tp("onLesson")}</h2>
          {mine && <p className="mt-1 text-pencil">{tp("known", { known: mine.known, total: mine.total })}</p>}
          <div className="mt-3 flex flex-wrap gap-3">
            {mine && <Link href={`/s/practice/run?lesson=${lesson.id}`} className="v2-cta">{tp("start")}</Link>}
            {terms ? <Link href={`/s/terms?lesson=${lesson.id}`} className="v2-cta v2-ghost">{tp("terms", { count: terms })}</Link> : null}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="materials-title" className="mt-8">
        <h2 id="materials-title" className="text-xl font-extrabold">
          {t("title")}
        </h2>
        {(materials ?? []).length === 0 ? (
          <p className="mt-2 text-pencil">{t("empty")}</p>
        ) : (
          <ul className="mt-3 divide-y divide-ruling rounded-[var(--radius-sheet)] border border-ruling bg-surface">
            {(materials ?? []).map((m) => (
              <li key={m.id} className="px-4 py-3">
                <p className="text-xs text-pencil">{t(`kind.${m.kind}`)}</p>
                <p className="text-lg font-semibold">{m.title}</p>
                {m.kind === "note" ? (
                  <p className="mt-2 whitespace-pre-line">{m.body}</p>
                ) : (
                  <a href={`/api/materials/${m.id}`} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
                    {t("open")}
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="ask-title" className="mt-8">
        <h2 id="ask-title" className="text-xl font-extrabold">{ta("onLesson")}</h2>
        <SharedAnswers items={shared ?? []} />
        <Link href={{ pathname: "/s/ask", query: { lesson: lesson.id } }} className="v2-cta v2-ghost mt-4 max-sm:w-full">{ta("askHere")}</Link>
      </section>
    </div>
  );
}
