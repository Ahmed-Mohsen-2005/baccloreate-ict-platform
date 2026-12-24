import { getTranslations, setRequestLocale } from "next-intl/server";
import { WorldMap } from "@/components/v2/world-map";
import { requireRole } from "@/lib/auth/viewer";
import { getCurriculum, localTitle } from "@/lib/curriculum";
import { createClient } from "@/lib/supabase/server";
import { latestLessonId } from "../latest-lesson";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("student.map");

export default async function MapPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewer = await requireRole("student", locale);
  const t = await getTranslations("student");
  const supabase = await createClient();
  const { data: student } = await supabase.from("students").select("grade_level_id, group_id, edition").eq("id", viewer.subjectId ?? "").maybeSingle();
  if (!student) return <p>{t("noGroupYet")}</p>;

  const [curriculum, currentId] = await Promise.all([getCurriculum(), latestLessonId(supabase, student.group_id, new Date())]);
  const titleLocale = student.edition === "ar" ? "ar" : "en";
  const units = (curriculum.find((g) => g.id === student.grade_level_id)?.units ?? []).map((u) => ({
    id: u.id,
    code: u.code,
    title: localTitle(u, titleLocale).text,
    domain: u.domain,
    lessons: u.lessons.map((l) => ({ id: l.id, code: l.code, title: localTitle(l, titleLocale).text })),
  }));
  return <WorldMap units={units} currentId={currentId} hrefBase="/s/lessons/" />;
}
