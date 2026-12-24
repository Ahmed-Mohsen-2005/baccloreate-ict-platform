import { getTranslations, setRequestLocale } from "next-intl/server";
import { QuizResults, type ResultRow } from "@/components/practice/quiz-results";
import { PageTitle } from "@/components/ui";
import { getDemoClass } from "../../people";
import { getDemoQuestions } from "../../questions";

export const dynamic = "force-dynamic"; // sample hand-in times are relative to now

const SCORES = [9, 7, 10, 6, 8, 5, 9, 10, 7, 8, 4, 9, null, null, 8];

export default async function DemoQuizzes({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("v2");
  const start = new Date();
  start.setUTCHours(start.getUTCHours() - 3);
  const rows: ResultRow[] = getDemoClass(locale).students.map((s, i) => {
    const score = SCORES[i] ?? null;
    return { id: s.id, name: s.name, score, max: score === null ? null : 10, status: score !== null ? "done" : i === 12 ? "working" : "notStarted", toReview: 0, submittedAt: score === null ? null : new Date(start.getTime() + i * 3 * 60_000).toISOString() };
  });
  const hard = getDemoQuestions(locale).slice(1).map((q, i) => ({ id: q.id, stem: q.stem, right: [4, 7, 9][i]!, total: 13 }));
  return <><PageTitle>{t("sampleQuiz")}</PageTitle><QuizResults rows={rows} hard={hard} /></>;
}
