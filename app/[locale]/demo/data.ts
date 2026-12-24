import { FALLBACK_CURRICULUM } from "@/content/curriculum-fallback";
import type { Domain } from "@/lib/db/domain";

export type DemoLesson = { id: string; code: string; title: string };
export type DemoUnit = { id: string; code: string; title: string; domain: Domain; lessons: DemoLesson[] };

/** The prototype never touches the database: titles come from the seed snapshot, progress from the browser. */
export function getDemoCurriculum(locale: string): { units: DemoUnit[]; lesson: DemoLesson } {
  const lang = locale === "ar" ? "ar" : "en";
  const units: DemoUnit[] = FALLBACK_CURRICULUM.find((g) => g.code === "g11")!.units.map((u) => ({
    id: u.code,
    code: u.code,
    title: u[lang] ?? u.en,
    domain: u.domain,
    lessons: u.lessons.map((l) => ({ id: l.code, code: l.code, title: l[lang] ?? l.en })),
  }));
  const lesson = units.flatMap((u) => u.lessons).find((l) => l.code === "2-1")!;
  return { units, lesson };
}
