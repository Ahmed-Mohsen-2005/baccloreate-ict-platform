import type { CurriculumGrade } from "@/lib/curriculum";
import type { Edition } from "@/lib/db/types";
import { ltrCode } from "@/lib/digits";

export type LessonOption = { id: string; label: string };
export type GradeOption = { id: string; label: string; editions: Edition[]; units: { id: string; label: string; lessons: LessonOption[] }[] };

/** The curriculum as nested choices for a form, titles in the reader's language. */
export function gradeOptions(curriculum: CurriculumGrade[], locale: string): GradeOption[] {
  const title = (r: { title_ar: string | null; title_en: string }) => (locale === "ar" && r.title_ar) || r.title_en;
  return curriculum.map((g) => ({
    id: g.id, label: title(g), editions: g.editions,
    units: g.units.map((u) => ({ id: u.id, label: `${ltrCode(u.code)} ${title(u)}`, lessons: u.lessons.map((l) => ({ id: l.id, label: `${ltrCode(l.code)} ${title(l)}` })) })),
  }));
}
export const lessonLabels = (grades: GradeOption[]) => new Map(grades.flatMap((g) => g.units.flatMap((u) => u.lessons.map((l) => [l.id, l.label] as const))));
