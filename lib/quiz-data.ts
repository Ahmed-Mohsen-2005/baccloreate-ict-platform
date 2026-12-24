import "server-only";
import type { Edition, QuizRow } from "@/lib/db/types";
import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;
export type RosterStudent = { id: string; display_name: string; group_id: string | null; grade_level_id: string; edition: Edition };

/** Teacher side: the students a quiz is meant for (same rule as app.quiz_for in the database). */
export function audience<S extends Omit<RosterStudent, "display_name">>(quiz: Pick<QuizRow, "grade_level_id" | "edition">, groupIds: string[], students: S[]): S[] {
  return students.filter((s) => s.grade_level_id === quiz.grade_level_id && (!quiz.edition || quiz.edition === s.edition) && (groupIds.length === 0 || groupIds.includes(s.group_id ?? "")));
}

export async function loadRoster(supabase: Supabase): Promise<RosterStudent[]> {
  const { data, error } = await supabase.from("students").select("id, display_name, group_id, grade_level_id, edition").eq("status", "active").is("deleted_at", null).order("display_name");
  if (error) throw new Error(`Could not load students: ${error.message}`);
  return data;
}

export type QuizStage = "draft" | "scheduled" | "open" | "closed" | "released";
export function quizStage(q: Pick<QuizRow, "published_at" | "results_released_at" | "opens_at" | "closes_at">, now: Date): QuizStage {
  if (!q.published_at) return "draft";
  if (q.results_released_at) return "released";
  if (new Date(q.opens_at) > now) return "scheduled";
  return q.closes_at && new Date(q.closes_at) <= now ? "closed" : "open";
}
