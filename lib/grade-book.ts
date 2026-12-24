import "server-only";
import type { QuizRow } from "@/lib/db/types";
import { audience, loadRoster } from "@/lib/quiz-data";
import { allRows } from "@/lib/supabase/all-rows";
import type { createClient } from "@/lib/supabase/server";

export type GradeCell = { score: number; max: number; waiting: boolean } | null;
export type GradeBook = { quizzes: QuizRow[]; students: { id: string; name: string; cells: GradeCell[]; average: number | null }[] };

/** One group against every quiz it was given. A quiz the student did not hand in counts in no average. */
export async function loadGradeBook(supabase: Awaited<ReturnType<typeof createClient>>, groupId: string): Promise<GradeBook> {
  const [quizzes, { data: targets }, roster] = await Promise.all([
    supabase.from("quizzes").select("*").not("published_at", "is", null).order("opens_at"),
    supabase.from("quiz_groups").select("*"),
    loadRoster(supabase),
  ]);
  if (quizzes.error) throw new Error(`Could not load quizzes: ${quizzes.error.message}`);
  const students = roster.filter((s) => s.group_id === groupId);
  const papers = students.length === 0 ? [] : await allRows((from, to) =>
    supabase.from("attempts").select("quiz_id, student_id, score, max_score, to_review").in("student_id", students.map((s) => s.id)).not("submitted_at", "is", null).order("id").range(from, to));
  const paper = new Map(papers.map((p) => [`${p.quiz_id}|${p.student_id}`, p]));
  const mine = quizzes.data.filter((q) => {
    const groupIds = (targets ?? []).filter((x) => x.quiz_id === q.id).map((x) => x.group_id);
    return audience(q, groupIds, students).length > 0 || papers.some((p) => p.quiz_id === q.id);
  });
  return {
    quizzes: mine,
    students: students.map((s) => {
      const cells = mine.map((q): GradeCell => {
        const p = paper.get(`${q.id}|${s.id}`);
        return p ? { score: Number(p.score), max: Number(p.max_score), waiting: p.to_review > 0 } : null;
      });
      const final = cells.filter((c): c is NonNullable<GradeCell> => c !== null && !c.waiting && c.max > 0);
      return { id: s.id, name: s.display_name, cells, average: final.length ? final.reduce((n, c) => n + c.score / c.max, 0) / final.length : null };
    }),
  };
}
