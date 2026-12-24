import "server-only";
import type { StudentQuizRow } from "@/lib/db/types";
import type { Mistake, Paper, QuestionFace } from "@/lib/questions";
import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;
// The database functions build these objects (migration 10), so their shape is trusted here and nowhere else.
const json = <T>(v: unknown) => v as T;

/** Practice is an addition to each page: if it cannot load, the page still opens without it, and the log says why. */
function orEmpty<T>(what: string, res: { data: T[] | null; error: { message: string } | null }): T[] {
  if (res.error) console.error(`[practice] ${what}:`, res.error.message);
  return res.data ?? [];
}

export type LessonProgress = Map<string, { total: number; known: number; seen: number }>;
export async function loadProgress(supabase: Supabase, studentId: string): Promise<LessonProgress> {
  const rows = orEmpty("progress", await supabase.rpc("lesson_progress", { p_student: studentId }));
  return new Map(rows.map((r) => [r.lesson_id, { total: r.total, known: r.known, seen: r.seen }]));
}

export const loadQuizzes = async (supabase: Supabase, studentId: string): Promise<StudentQuizRow[]> => orEmpty("quizzes", await supabase.rpc("my_quizzes", { p_student: studentId }));

export async function loadBatch(supabase: Supabase, lessons: string[] | null, due: boolean, limit: number): Promise<QuestionFace[]> {
  const { data, error } = await supabase.rpc("practice_batch", { p_lessons: lessons, p_due: due, p_limit: limit });
  if (error) throw new Error(`Could not load practice: ${error.message}`);
  return json<QuestionFace[]>(data);
}
export async function loadMistakes(supabase: Supabase): Promise<Mistake[]> {
  const { data, error } = await supabase.rpc("my_mistakes");
  if (error) throw new Error(`Could not load mistakes: ${error.message}`);
  return json<Mistake[]>(data);
}
export async function loadPaper(supabase: Supabase, quizId: string): Promise<Paper | null> {
  const { data, error } = await supabase.rpc("my_paper", { p_quiz: quizId });
  if (error) throw new Error(`Could not load the quiz: ${error.message}`);
  return json<Paper | null>(data);
}

export const cairoDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", dateStyle: "short" }).format(d);

export type PracticeWeek = { day: string; answered: number }[];
/** The last seven days per student, today last. */
export async function loadWeeks(supabase: Supabase, studentIds: string[], now: Date): Promise<Map<string, PracticeWeek>> {
  const days = [6, 5, 4, 3, 2, 1, 0].map((n) => cairoDay(new Date(now.getTime() - n * 24 * 3600_000)));
  if (studentIds.length === 0) return new Map();
  const rows = orEmpty("days", await supabase.from("practice_days").select("*").in("student_id", studentIds).gte("day", days[0]!));
  return new Map(studentIds.map((id) => [id, days.map((day) => ({ day, answered: rows.find((r) => r.student_id === id && r.day === day)?.answered ?? 0 }))]));
}

/** Counted from the notebook itself, so a question held back by an open quiz is not promised here. */
export async function countDue(supabase: Supabase, now: Date): Promise<number> {
  const today = cairoDay(now);
  return loadMistakes(supabase).then((m) => m.filter((x) => x.dueOn <= today).length, (e: Error) => { console.error("[practice] due:", e.message); return 0; });
}
