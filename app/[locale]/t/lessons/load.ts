import "server-only";
import { INTERACTIVE_LESSONS, lessonVersion } from "@/content/lessons";
import { getCurriculum } from "@/lib/curriculum";
import type { InteractiveLessonRow } from "@/lib/db/types";

export type Stage = "draft" | "changed" | "live";

/** Every written lesson with its place in the curriculum. */
export async function writtenLessons() {
  const curriculum = await getCurriculum();
  return INTERACTIVE_LESSONS.flatMap((content) => {
    const grade = curriculum.find((g) => g.code === content.grade);
    const unit = grade?.units.find((u) => u.lessons.some((l) => l.code === content.code));
    const lesson = unit?.lessons.find((l) => l.code === content.code);
    return grade && unit && lesson ? [{ content, version: lessonVersion(content), grade, unit, lesson }] : [];
  });
}

export const stageOf = (version: string, row: Pick<InteractiveLessonRow, "version"> | null | undefined): Stage => (!row ? "draft" : row.version === version ? "live" : "changed");
