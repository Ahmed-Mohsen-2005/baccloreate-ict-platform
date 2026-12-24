import "server-only";
import { cache } from "react";
import { FALLBACK_CURRICULUM } from "@/content/curriculum-fallback";
import type { GradeLevelRow, LessonRow, SiteSettingsRow, TopicRow, UnitRow } from "@/lib/db/types";
import { createClient } from "@/lib/supabase/server";

export type CurriculumLesson = LessonRow;
export type CurriculumUnit = UnitRow & { lessons: CurriculumLesson[] };
export type CurriculumGrade = GradeLevelRow & { units: CurriculumUnit[] };

/** The whole curriculum tree, ordered. Public data (RLS allows anon reads). */
export const getCurriculum = cache(async (): Promise<CurriculumGrade[]> => {
  const supabase = await createClient();
  const [grades, units, lessons] = await Promise.all([
    supabase.from("grade_levels").select("*").order("position"),
    supabase.from("units").select("*").order("position"),
    supabase.from("lessons").select("*").order("position"),
  ]);
  const failure = grades.error ?? units.error ?? lessons.error;
  if (failure) throw new Error(`Could not load the curriculum: ${failure.message}`);
  // The combined check above doesn't narrow each result for TypeScript, so default explicitly.
  const gradeRows = grades.data ?? [];
  const unitRows = units.data ?? [];
  const lessonRows = lessons.data ?? [];
  const lessonsByUnit = new Map<string, CurriculumLesson[]>();
  for (const lesson of lessonRows) {
    lessonsByUnit.set(lesson.unit_id, [...(lessonsByUnit.get(lesson.unit_id) ?? []), lesson]);
  }
  return gradeRows.map((grade) => ({
    ...grade,
    units: unitRows
      .filter((u) => u.grade_level_id === grade.id)
      .map((u) => ({ ...u, lessons: lessonsByUnit.get(u.id) ?? [] })),
  }));
});

/**
 * For public pages only: if the database cannot be reached, serve the built-in snapshot instead of an
 * error page. `offline` tells the page to warn that signing in will not work right now.
 */
export const getPublicCurriculum = cache(async (): Promise<{ grades: CurriculumGrade[]; offline: boolean }> => {
  try {
    return { grades: await getCurriculum(), offline: false };
  } catch (error) {
    console.error("[curriculum] database unreachable, serving the snapshot:", error);
    return { grades: snapshot(), offline: true };
  }
});

function snapshot(): CurriculumGrade[] {
  const stamps = { created_at: "", updated_at: "" };
  return FALLBACK_CURRICULUM.map((g, gi) => ({
    ...stamps, id: g.code, code: g.code, number: g.number, title_ar: g.ar, title_en: g.en, editions: g.editions, position: gi + 1,
    units: g.units.map((u, ui) => ({
      ...stamps, id: `${g.code}-${u.code}`, grade_level_id: g.code, code: u.code, title_ar: u.ar, title_en: u.en, term: u.term, domain: u.domain, position: ui + 1,
      lessons: u.lessons.map((l, li) => ({
        ...stamps, id: `${g.code}-${l.code}`, unit_id: `${g.code}-${u.code}`, code: l.code, title_ar: l.ar, title_en: l.en, page_en: null, page_ar: null, domain: l.domain, position: li + 1,
      })),
    })),
  }));
}

/** Topics are loaded only on the curriculum editor, keeping public page queries lean. */
export const getTopics = cache(async (): Promise<TopicRow[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("topics").select("*").order("lesson_id").order("position");
  if (error) throw new Error(`Could not load lesson topics: ${error.message}`);
  return data ?? [];
});

/** Title in the reader's language, falling back to English (Grade 10 is English only). */
export function localTitle(row: { title_ar: string | null; title_en: string }, locale: string): { text: string; lang: "ar" | "en" } {
  if (locale === "ar" && row.title_ar) return { text: row.title_ar, lang: "ar" };
  return { text: row.title_en, lang: "en" };
}

export const getSiteSettings = cache(async (): Promise<SiteSettingsRow | null> => {
  const supabase = await createClient();
  const { data } = await supabase.from("site_settings").select("*").maybeSingle();
  return data;
});
