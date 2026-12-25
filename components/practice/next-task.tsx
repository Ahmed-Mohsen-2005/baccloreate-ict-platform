import { useFormatter, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { StudentTask } from "@/lib/student-task";

export function NextTask({ task }: { task: StudentTask }) {
  const t = useTranslations("practice.task");
  const tk = useTranslations("quiz.kind");
  const format = useFormatter();
  return (
    <section aria-labelledby="task-title" className="rounded-3xl bg-accent p-6 text-paper">
      <h2 id="task-title" className="opacity-90">{t("now")}</h2>
      <p className="mt-1 font-display text-2xl font-extrabold leading-snug sm:text-3xl">
        {task.kind === "quiz" ? <>{tk(task.quizKind)}: <bdi>{task.title}</bdi></> : task.kind === "result" ? <>{t("result")}: <bdi>{task.title}</bdi></> : task.kind === "play" ? t("play", { minutes: task.minutes }) : t(task.kind, { count: task.count })}
      </p>
      {task.kind === "quiz" && task.closesAt && <p className="mt-1">{t("closes", { date: format.dateTime(new Date(task.closesAt), { weekday: "long", hour: "numeric", minute: "2-digit", timeZone: "Africa/Cairo" }) })}</p>}
      <Link href={task.href} className="mt-5 inline-flex min-h-14 w-full items-center justify-center rounded-[18px] bg-paper px-7 text-lg font-semibold text-ink no-underline sm:w-auto">{t(task.kind === "quiz" && task.started ? "continue" : `go.${task.kind}`)}</Link>
    </section>
  );
}
