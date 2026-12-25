import type { QuizKind, StudentQuizRow } from "@/lib/db/types";

export type StudentTask =
  | { kind: "quiz"; href: string; title: string; quizKind: QuizKind; closesAt: string | null; started: boolean }
  | { kind: "mistakes"; href: string; count: number }
  | { kind: "result"; href: string; title: string }
  | { kind: "play"; href: string; minutes: number }
  | { kind: "lesson"; href: string; count: number };
const FRESH = 3 * 24 * 3600_000;

/** One thing to do, chosen for the student: a quiz that is running out, then what is due, then a new result, then the latest interactive lesson, then new questions. */
export function studentTask({ quizzes, due, play = null, lesson, now }: { quizzes: StudentQuizRow[]; due: number; play?: { id: string; minutes: number } | null; lesson: { id: string; left: number } | null; now: Date }): StudentTask | null {
  const open = quizzes.filter((q) => q.state === "started" || q.state === "open").sort((a, b) =>
    Number(b.state === "started") - Number(a.state === "started") || (a.closes_at ? Date.parse(a.closes_at) : Infinity) - (b.closes_at ? Date.parse(b.closes_at) : Infinity))[0];
  if (open) return { kind: "quiz", href: `/s/quizzes/${open.id}`, title: open.title, quizKind: open.kind, closesAt: open.closes_at, started: open.state === "started" };
  if (due > 0) return { kind: "mistakes", href: "/s/practice/run?due=1", count: due };
  const result = quizzes.find((q) => q.state === "released" && q.submitted_at && now.getTime() - Date.parse(q.submitted_at) < FRESH);
  if (result) return { kind: "result", href: `/s/quizzes/${result.id}`, title: result.title };
  if (play) return { kind: "play", href: `/s/lessons/${play.id}/play`, minutes: play.minutes };
  if (lesson && lesson.left > 0) return { kind: "lesson", href: `/s/practice/run?lesson=${lesson.id}`, count: lesson.left };
  return null;
}
