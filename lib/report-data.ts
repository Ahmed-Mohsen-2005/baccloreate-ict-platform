import "server-only";
import { loadMarks } from "@/lib/follow-up-data";
import { SIGNAL_LENGTH, marksByStudent } from "@/lib/follow-up";
import { audience, type RosterStudent } from "@/lib/quiz-data";
import { zonedToUtc } from "@/lib/schedule";
import type { createClient } from "@/lib/supabase/server";
import { addDays, weekDays, type ReportFacts } from "@/lib/weekly-report";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** The instants between which a week (Saturday to Friday in Cairo) lies. */
export function weekRange(week: string): { from: string; to: string } {
  const at = (day: string) => {
    const [y, m, d] = day.split("-").map(Number);
    return zonedToUtc(y!, m!, d!, 0, 0, "Africa/Cairo").toISOString();
  };
  return { from: at(week), to: at(addDays(week, 7)) };
}

/** The week in numbers for each student. A failed read throws: a report must never say "no classes" because a query failed. */
export async function loadFacts(supabase: Supabase, students: RosterStudent[], week: string, now: Date): Promise<Map<string, ReportFacts>> {
  const { from, to } = weekRange(week);
  const days = weekDays(week);
  const [sessions, practice, quizzes, recent] = await Promise.all([
    supabase.from("class_sessions").select("id, starts_at").gte("starts_at", from).lt("starts_at", to),
    supabase.from("practice_days").select("student_id, day, answered").gte("day", days[0]!).lte("day", days[6]!),
    supabase.from("quizzes").select("id, title, grade_level_id, edition, closes_at, results_released_at").not("published_at", "is", null)
      .or(`and(results_released_at.gte.${from},results_released_at.lt.${to}),and(closes_at.gte.${from},closes_at.lt.${to})`),
    loadMarks(supabase, now),
  ]);
  const ids = (sessions.data ?? []).map((s) => s.id);
  const quizIds = (quizzes.data ?? []).map((q) => q.id);
  const [attendance, attempts, targets] = await Promise.all([
    supabase.from("attendance").select("student_id, session_id, status").in("session_id", ids),
    supabase.from("attempts").select("quiz_id, student_id, submitted_at, score, max_score").in("quiz_id", quizIds),
    supabase.from("quiz_groups").select("quiz_id, group_id").in("quiz_id", quizIds),
  ]);
  const failure = [sessions, practice, quizzes, attendance, attempts, targets].find((r) => r.error)?.error;
  if (failure) throw new Error(`Could not load the week: ${failure.message}`);

  const marks = marksByStudent(attendance.data ?? [], sessions.data ?? []);
  const inWeek = (iso: string | null) => iso !== null && Date.parse(iso) >= Date.parse(from) && Date.parse(iso) < Date.parse(to);
  return new Map(students.map((s) => {
    const mine = (quizzes.data ?? []).filter((q) => audience(q, (targets.data ?? []).filter((x) => x.quiz_id === q.id).map((x) => x.group_id), [s]).length > 0);
    const attempt = (quizId: string) => (attempts.data ?? []).find((a) => a.quiz_id === quizId && a.student_id === s.id);
    return [s.id, {
      marks: marks.get(s.id) ?? [],
      recent: (recent.get(s.id) ?? []).slice(-SIGNAL_LENGTH),
      week: days.map((day) => ({ day, answered: (practice.data ?? []).find((p) => p.student_id === s.id && p.day === day)?.answered ?? 0 })),
      results: mine.filter((q) => inWeek(q.results_released_at)).flatMap((q) => {
        const a = attempt(q.id);
        return a?.submitted_at && a.score !== null && a.max_score !== null ? [{ title: q.title, score: Number(a.score), max: Number(a.max_score) }] : [];
      }),
      missed: mine.filter((q) => inWeek(q.closes_at) && Date.parse(q.closes_at!) <= now.getTime() && !attempt(q.id)).map((q) => q.title),
    }];
  }));
}
