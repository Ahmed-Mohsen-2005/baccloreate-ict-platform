import { useFormatter, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { tidy } from "@/lib/questions";

export type ResultRow = { id: string; name: string; status: "notStarted" | "working" | "done"; score: number | null; max: number | null; toReview: number; submittedAt: string | null };
export type HardQuestion = { id: string; stem: string; right: number; total: number };

/** What the class got, and what the class did not understand. Names stay on the teacher's side only. */
export function QuizResults({ rows, hard, studentHref }: { rows: ResultRow[]; hard: HardQuestion[]; studentHref?: string }) {
  const t = useTranslations("teacher.quizzes.results");
  const format = useFormatter();
  const done = rows.filter((r) => r.status === "done");
  const graded = done.filter((r) => r.max);
  const average = graded.length ? graded.reduce((n, r) => n + r.score! / r.max!, 0) / graded.length : null;
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <section aria-labelledby="papers">
        <h2 id="papers" className="text-lg font-extrabold">{t("papers", { done: done.length, total: rows.length })}</h2>
        {average !== null && <p className="text-pencil">{t("average", { percent: Math.round(average * 100) })}</p>}
        <ul className="mt-2 divide-y divide-ruling">
          {rows.map((r) => (
            <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-3">
              <span className="font-semibold">{studentHref ? <Link href={`${studentHref}${r.id}`} className="underline decoration-ruling underline-offset-4">{r.name}</Link> : r.name}</span>
              {r.status === "done" ? <bdi className="font-display text-lg font-extrabold tabular-nums" dir="ltr">{tidy(r.score)} / {tidy(r.max)}</bdi> : <span className={r.status === "working" ? "text-accent" : "text-pencil"}>{t(r.status)}</span>}
              {r.status === "done" && (
                <span className="col-span-2 flex items-center gap-3">
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-ink/10" aria-hidden><span className="block h-full rounded-full bg-accent" style={{ width: `${r.max ? (r.score! / r.max) * 100 : 0}%` }} /></span>
                  {r.toReview > 0 && <span className="shrink-0 text-sm font-semibold text-margin">{t("toReview", { count: r.toReview })}</span>}
                  {r.submittedAt && <time dateTime={r.submittedAt} className="shrink-0 text-sm text-pencil">{format.dateTime(new Date(r.submittedAt), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Cairo" })}</time>}
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="hard">
        <h2 id="hard" className="text-lg font-extrabold">{t("hard")}</h2>
        <p className="text-pencil">{t(hard.length ? "hardHint" : "hardEmpty")}</p>
        <ol className="mt-2 divide-y divide-ruling">
          {hard.map((q) => (
            <li key={q.id} className="py-3">
              <p dir="auto" className="line-clamp-3 text-start">{q.stem}</p>
              <p className="mt-1 text-sm font-semibold text-margin">{t("wrongBy", { wrong: q.total - q.right, total: q.total })}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
