import { getTranslations, setRequestLocale } from "next-intl/server";
import { z } from "zod";
import { Link } from "@/i18n/navigation";
import { requireRole } from "@/lib/auth/viewer";
import { getCurriculum } from "@/lib/curriculum";
import { domainClass } from "@/lib/db/domain";
import { pageTitle } from "@/lib/page-title";
import { loadBatch } from "@/lib/practice-data";
import { createClient } from "@/lib/supabase/server";
import { RunClient } from "./run-client";

export const generateMetadata = pageTitle("student.practice");

export default async function RunPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ lesson?: string; due?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireRole("student", locale);
  const query = await searchParams;
  const t = await getTranslations("practice");
  const due = query.due === "1";
  const lesson = z.uuid().safeParse(query.lesson);
  const lessons = lesson.success ? [lesson.data] : null;
  const supabase = await createClient();
  const [questions, curriculum] = await Promise.all([loadBatch(supabase, lessons, due, due ? 20 : 10), getCurriculum()]);
  const unit = lesson.success ? curriculum.flatMap((g) => g.units).find((u) => u.lessons.some((l) => l.id === lesson.data)) : undefined;

  if (questions.length === 0)
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-start gap-5 pt-6">
        <h1 className="text-3xl font-extrabold">{t(due ? "nothingDue" : "nothingHere")}</h1>
        <p className="text-lg">{t(due ? "nothingDueBody" : "nothingHereBody")}</p>
        <Link href="/s/practice" className="v2-cta">{t("title")}</Link>
      </div>
    );
  return <div className={unit ? domainClass(unit.domain) : "domain-cipher"}><RunClient questions={questions} lessons={lessons} due={due} title={t(due ? "notebook.title" : "title")} /></div>;
}
