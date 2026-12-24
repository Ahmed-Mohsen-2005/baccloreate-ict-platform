import { useFormatter, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { QuizKind, StudentQuizRow } from "@/lib/db/types";

export type StudentTask =
  | { kind: "quiz"; href: string; title: string; quizKind: QuizKind; closesAt: string | null; started: boolean }
  | { kind: "mistakes"; href: string; count: number }
  | { kind: "result"; href: string; title: string }
  | { kind: "lesson"; href: string; count: number };
const FRESH = 3 * 24 * 3600_000;

/** One thing to do, chosen for the student: a quiz that is running out, then what is due, then a new result, then new questions. */
export function studentTask({ quizzes, due, lesson, now }: { quizzes: StudentQuizRow[]; due: number; lesson: { id: string; left: number } | null; now: Date }): StudentTask | null {
  const open = quizzes.filter((q) => q.state === "started" || q.state === "open").sort((a, b) =>
    Number(b.state === "started") - Number(a.state === "started") || (a.closes_at ? Date.parse(a.closes_at) : Infinity) - (b.closes_at ? Date.parse(b.closes_at) : Infinity))[0];
  if (open) return { kind: "quiz", href: `/s/quizzes/${open.id}`, title: open.title, quizKind: open.kind, closesAt: open.closes_at, started: open.state === "started" };
  if (due > 0) return { kind: "mistakes", href: "/s/practice/run?due=1", count: due };
  const result = quizzes.find((q) => q.state === "released" && q.submitted_at && now.getTime() - Date.parse(q.submitted_at) < FRESH);
  if (result) return { kind: "result", href: `/s/quizzes/${result.id}`, title: result.title };
  if (lesson && lesson.left > 0) return { kind: "lesson", href: `/s/practice/run?lesson=${lesson.id}`, count: lesson.left };
  return null;
}

export function NextTask({ task }: { task: StudentTask }) {
  const t = useTranslations("practice.task");
  const tk = useTranslations("quiz.kind");
  const format = useFormatter();
  return (
    <section aria-labelledby="task-title" className="rounded-3xl bg-accent p-6 text-paper">
      <h2 id="task-title" className="opacity-90">{t("now")}</h2>
      <p className="mt-1 font-display text-2xl font-extrabold leading-snug sm:text-3xl">
        {task.kind === "quiz" ? <>{tk(task.quizKind)}: <bdi>{task.title}</bdi></> : task.kind === "result" ? <>{t("result")}: <bdi>{task.title}</bdi></> : t(task.kind, { count: task.count })}
      </p>
      {task.kind === "quiz" && task.closesAt && <p className="mt-1">{t("closes", { date: format.dateTime(new Date(task.closesAt), { weekday: "long", hour: "numeric", minute: "2-digit", timeZone: "Africa/Cairo" }) })}</p>}
      <Link href={task.href} className="mt-5 inline-flex min-h-14 w-full items-center justify-center rounded-[18px] bg-paper px-7 text-lg font-semibold text-ink no-underline sm:w-auto">{t(task.kind === "quiz" && task.started ? "continue" : `go.${task.kind}`)}</Link>
    </section>
  );
}
