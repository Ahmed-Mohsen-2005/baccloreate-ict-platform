import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LessonPlayer } from "@/components/lessons/player";
import { domainClass } from "@/lib/db/domain";
import { startStep } from "@/lib/lessons-data";
import { pageTitle } from "@/lib/page-title";
import { createClient } from "@/lib/supabase/server";
import { stageOf, writtenLessons } from "../load";
import { PublishLesson } from "../publish";

export const generateMetadata = pageTitle("teacher.lessons");

/** The lesson exactly as students see it, with free movement between steps. Nothing is recorded. */
export default async function PreviewPage({ params, searchParams }: { params: Promise<{ locale: string; lesson: string }>; searchParams: Promise<{ step?: string }> }) {
  const { locale, lesson: id } = await params;
  setRequestLocale(locale);
  const item = (await writtenLessons()).find((x) => x.lesson.id === id);
  if (!item) notFound();
  const t = await getTranslations("teacher.lessons");
  const supabase = await createClient();
  const { data: row } = await supabase.from("interactive_lessons").select("version").eq("lesson_id", id).maybeSingle();
  const stage = stageOf(item.version, row);
  return (
    <div className={domainClass(item.lesson.domain ?? item.unit.domain)}>
      <div className="mx-auto mb-4 flex max-w-xl flex-wrap items-center justify-between gap-3 rounded-2xl bg-ink/6 p-4">
        <p className="min-w-0 flex-1 basis-56"><strong className="block">{t(`stage.${stage}`)}</strong>{t("previewNote")}</p>
        <PublishLesson id={id} version={item.version} code={item.content.code} stage={stage} />
      </div>
      <LessonPlayer review lesson={item.content} edition={locale === "ar" ? "ar" : "en"} start={startStep((await searchParams).step)} exitHref="/t/lessons" after={[{ href: "/t/lessons", label: t("back") }]} />
    </div>
  );
}
