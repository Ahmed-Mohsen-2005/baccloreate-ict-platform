import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { tidy, type PaperQuestion } from "@/lib/questions";
import { AnswerInput, Stem } from "./answer-input";
import { Wire } from "./wire";

/** The corrected paper. Mistakes come first, because that is what the student opened it for. */
export function PaperReview({ title, score, max, questions, notebookHref }: { title: string; score: number; max: number; questions: PaperQuestion[]; notebookHref: string }) {
  const t = useTranslations("quiz.review");
  const held = questions.filter((q) => q.held).length;
  const lost = questions.map((q, i) => ({ q, n: i + 1 })).filter(({ q }) => !q.held && Number(q.earned ?? 0) < Number(q.points));
  const full = questions.map((q, i) => ({ q, n: i + 1 })).filter(({ q }) => !q.held && Number(q.earned ?? 0) >= Number(q.points));
  const list = (rows: typeof lost) => (
    <ol className="flex flex-col divide-y divide-ink/10">
      {rows.map(({ q, n }) => (
        <li key={q.id} className="py-8">
          <p className="mb-2 text-pencil">{t("question", { n, earned: tidy(q.earned), points: tidy(q.points) })}</p>
          <div className="mb-4"><Stem question={q} as="p" /></div>
          <AnswerInput name={q.id} question={q} value={q.response} answer={q.answer ?? {}} right={q.right ?? null} />
          {q.note && <p className="mt-4 text-lg"><span className="font-extrabold">{t("note")}</span> <bdi>{q.note}</bdi></p>}
          {q.explanation && <div className="unit-rule mt-4 ps-4"><p className="font-extrabold">{t(q.type === "open" ? "model" : "why")}</p><p dir={q.dir} className="whitespace-pre-line text-start text-lg">{q.explanation}</p></div>}
        </li>
      ))}
    </ol>
  );
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-xl font-extrabold"><bdi>{title}</bdi></h1>
      <p className="mt-2 font-display text-4xl font-extrabold tabular-nums"><span className="sr-only">{t("score")} </span><bdi dir="ltr">{tidy(score)} / {tidy(max)}</bdi></p>
      <div className="mt-5"><Wire total={questions.length} marks={questions.map((q) => (q.held ? null : Number(q.earned ?? 0) >= Number(q.points)))} label={t("summary", { right: full.length, total: questions.length })} /></div>
      {lost.length > 0 ? (
        <>
          <p className="mt-6 text-lg">{t("inNotebook")}</p>
          <Link href={notebookHref} className="v2-cta mt-4">{t("openNotebook")}</Link>
          <h2 className="mt-10 text-xl font-extrabold">{t("lost", { count: lost.length })}</h2>
          {list(lost)}
        </>
      ) : held === 0 && <p className="mt-6 text-lg">{t("perfect")}</p>}
      {held > 0 && <p className="mt-6 text-lg">{t("held", { count: held })}</p>}
      {full.length > 0 && <details className="mt-6"><summary className="min-h-11 cursor-pointer py-2 text-xl font-extrabold">{t("full", { count: full.length })}</summary>{list(full)}</details>}
    </div>
  );
}
