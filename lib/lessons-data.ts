import "server-only";
import { findLesson, lessonVersion } from "@/content/lessons";
import type { InteractiveLesson } from "@/content/lessons/types";
import type { LessonRunRow } from "@/lib/db/types";
import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/**
 * The lesson a student may open: written, published by the teacher, and unchanged since.
 * If the tables cannot be read (migration 11 not run yet) the lesson page still works, without it.
 */
export async function publishedLesson(supabase: Supabase, grade: string, lesson: { id: string; code: string }): Promise<{ content: InteractiveLesson; run: LessonRunRow | null } | null> {
  const content = findLesson(grade, lesson.code);
  if (!content) return null;
  const [published, run] = await Promise.all([
    supabase.from("interactive_lessons").select("version").eq("lesson_id", lesson.id).maybeSingle(),
    supabase.from("lesson_runs").select("*").eq("lesson_id", lesson.id).maybeSingle(),
  ]);
  const error = published.error ?? run.error;
  if (error) console.error("[lessons]", error.message);
  return published.data?.version === lessonVersion(content) ? { content, run: run.data } : null;
}

export const startStep = (raw: string | undefined) => Math.max(0, (Number.parseInt(raw ?? "1", 10) || 1) - 1);
