import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { AnswerInput, Stem } from "@/components/practice/answer-input";
import { Link } from "@/i18n/navigation";
import { requireRole } from "@/lib/auth/viewer";
import { pageTitle } from "@/lib/page-title";
import { cairoDay, loadMistakes } from "@/lib/practice-data";
import { createClient } from "@/lib/supabase/server";

export const generateMetadata = pageTitle("student.mistakes");
const STEPS = 3;

export default async function MistakesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireRole("student", locale);
  const t = await getTranslations("practice");
  const format = await getFormatter();
  const mistakes = await loadMistakes(await createClient());
  const today = cairoDay(new Date());
  const due = mistakes.filter((m) => m.dueOn <= today).length;
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-extrabold sm:text-4xl">{t("notebook.title")}</h1>
      <p className="mt-2 text-lg">{t(mistakes.length ? "notebook.how" : "notebook.empty")}</p>
      {due > 0 && <Link href="/s/practice/run?due=1" className="v2-cta mt-5 w-full sm:w-auto">{t("notebook.solveCount", { count: due })}</Link>}
      <ul className="mt-6 divide-y divide-ink/10">
        {mistakes.map((m) => (
          <li key={m.id} className="py-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <p className={m.dueOn <= today ? "font-semibold text-accent" : "text-pencil"}>{m.dueOn <= today ? t("notebook.today") : t("notebook.on", { date: format.dateTime(new Date(`${m.dueOn}T12:00:00Z`), { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Cairo" }) })}</p>
              <span role="img" aria-label={t("notebook.steps", { done: m.box, total: STEPS })} className="flex gap-1.5">{Array.from({ length: STEPS }, (_, i) => <span key={i} className={`h-2.5 w-8 rounded-full ${i < m.box ? "bg-accent" : "bg-ink/15"}`} />)}</span>
            </div>
            <Stem question={m} as="p" />
            {/* The answer stays folded: trying to remember it is the exercise. */}
            <details className="mt-2">
              <summary className="min-h-11 cursor-pointer py-2 underline underline-offset-4">{t("notebook.reveal")}</summary>
              <div className="mt-2"><AnswerInput name={m.id} question={m} value={m.answer.correct ? { pick: m.answer.correct } : { text: m.answer.accept?.[0] ?? "" }} answer={m.answer} right reveal /></div>
              {m.explanation && <p dir={m.dir} className="unit-rule mt-4 whitespace-pre-line ps-4 text-start text-lg">{m.explanation}</p>}
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
