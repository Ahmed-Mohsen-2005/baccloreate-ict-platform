import { useFormatter, useTranslations } from "next-intl";
import type { StudentQuizRow } from "@/lib/db/types";
import { tidy } from "@/lib/questions";
import { PracticeWeekStrip } from "./week";

export type ChildPracticeData = { quizzes: StudentQuizRow[]; week: { day: string; answered: number }[] };

/** For the parent (and the teacher's student page): results that were released, what is still to be done, and practice at home. */
export function ChildPractice({ data, audience = "parent" }: { data: ChildPracticeData; audience?: "parent" | "teacher" }) {
  const t = useTranslations("follow.practice");
  const tk = useTranslations("quiz.kind");
  const format = useFormatter();
  const released = data.quizzes.filter((q) => q.state === "released").slice(0, 5);
  const todo = data.quizzes.filter((q) => q.state === "open" || q.state === "started");
  const missed = data.quizzes.filter((q) => q.state === "missed").slice(0, 3);
  const answered = data.week.reduce((n, d) => n + d.answered, 0);
  const days = data.week.filter((d) => d.answered > 0).length;
  const name = (q: StudentQuizRow) => <span className="min-w-0"><span className="block text-base text-pencil">{tk(q.kind)}</span><bdi className="font-semibold">{q.title}</bdi></span>;
  return (
    <section aria-label={t("results")} className="v2-glass p-6">
      <h3 className="text-xl font-extrabold">{t("results")}</h3>
      {released.length === 0 && <p className="mt-1 text-pencil">{t("noResults")}</p>}
      <ul className="divide-y divide-ink/10">
        {released.map((q) => (
          <li key={q.id} className="flex items-center justify-between gap-4 py-3">{name(q)}<bdi dir="ltr" className="shrink-0 font-display text-2xl font-extrabold tabular-nums">{tidy(q.score)} / {tidy(q.max_score)}</bdi></li>
        ))}
        {todo.map((q) => (
          <li key={q.id} className="flex items-center justify-between gap-4 py-3">{name(q)}<span className="shrink-0 text-end font-semibold text-accent">{q.closes_at ? t("todoBy", { date: format.dateTime(new Date(q.closes_at), { weekday: "long", hour: "numeric", timeZone: "Africa/Cairo" }) }) : t("todo")}</span></li>
        ))}
        {missed.map((q) => <li key={q.id} className="flex items-center justify-between gap-4 py-3">{name(q)}<span className="shrink-0 font-semibold text-margin">{t("missed")}</span></li>)}
      </ul>
      <h3 className="mt-4 border-t border-ink/10 pt-4 text-xl font-extrabold">{t(audience === "parent" ? "home" : "practice")}</h3>
      <p className="mb-4 mt-1">{answered ? t("weekSummary", { count: answered, days }) : t("weekEmpty")}</p>
      <PracticeWeekStrip week={data.week} />
    </section>
  );
}
