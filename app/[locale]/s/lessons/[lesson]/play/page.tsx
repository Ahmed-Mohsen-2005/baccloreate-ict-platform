import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { z } from "zod";
import { LessonPlayer } from "@/components/lessons/player";
import { redirect } from "@/i18n/navigation";
import { requireRole } from "@/lib/auth/viewer";
import { getCurriculum } from "@/lib/curriculum";
import { domainClass } from "@/lib/db/domain";
import { publishedLesson, startStep } from "@/lib/lessons-data";
import { pageTitle } from "@/lib/page-title";
import { createClient } from "@/lib/supabase/server";
import { finishLesson } from "./actions";

export const generateMetadata = pageTitle("student.lesson");

export default async function PlayPage({ params, searchParams }: { params: Promise<{ locale: string; lesson: string }>; searchParams: Promise<{ step?: string }> }) {
  const { locale, lesson: lessonId } = await params;
  setRequestLocale(locale);
  const viewer = await requireRole("student", locale);
  if (!z.uuid().safeParse(lessonId).success) notFound();
  const supabase = await createClient();
  const [{ data: student }, curriculum, { step }, t] = await Promise.all([
    supabase.from("students").select("grade_level_id, edition").eq("id", viewer.subjectId ?? "").maybeSingle(),
    getCurriculum(), searchParams, getTranslations("play"),
  ]);
  const grade = curriculum.find((g) => g.id === student?.grade_level_id);
  const unit = grade?.units.find((u) => u.lessons.some((l) => l.id === lessonId));
  const lesson = unit?.lessons.find((l) => l.id === lessonId);
  if (!student || !grade || !unit || !lesson) notFound();
  const open = await publishedLesson(supabase, grade.code, lesson);
  if (!open) return redirect({ href: `/s/lessons/${lesson.id}`, locale });
  return (
    <div className={domainClass(lesson.domain ?? unit.domain)}>
      <LessonPlayer lesson={open.content} edition={student.edition === "ar" ? "ar" : "en"} start={startStep(step)} exitHref={`/s/lessons/${lesson.id}`} save={finishLesson.bind(null, lesson.id)} after={[{ href: `/s/lessons/${lesson.id}`, label: t("toLesson") }, { href: "/s", label: t("toHome") }]} />
    </div>
  );
}
