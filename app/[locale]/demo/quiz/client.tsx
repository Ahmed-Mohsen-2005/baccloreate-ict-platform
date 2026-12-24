"use client";

import { useRef, useState } from "react";
import { PaperReview } from "@/components/practice/paper-review";
import { QuizRunner } from "@/components/practice/quiz-runner";
import type { QuestionResponse } from "@/lib/questions";
import { asPaper, isRight, type DemoQuestion } from "../questions";

const MINUTES = 10;
/** The same quiz screen students get, graded in the browser and shown at once instead of waiting for a teacher. */
export function DemoQuiz({ questions, title }: { questions: DemoQuestion[]; title: string }) {
  const paper = asPaper(questions);
  const answers = useRef<Record<string, QuestionResponse | null>>({});
  const [final, setFinal] = useState<Record<string, QuestionResponse | null> | null>(null);
  if (!final)
    return (
      <QuizRunner quizId="demo" owner="demo" title={title} questions={paper} now="2026-01-01T00:00:00Z" deadlineAt={`2026-01-01T00:${MINUTES}:00Z`}
        save={async (_, a) => { answers.current = { ...answers.current, ...a }; return "saved"; }} onDone={() => setFinal(answers.current)} />
    );
  const corrected = paper.map((q, i) => {
    const source = questions[i]!;
    const response = final[q.id] ?? null;
    const right = isRight(source, response);
    return { ...q, response, right, answer: source.answer, explanation: source.explanation, earned: right ? q.points : 0 };
  });
  return <PaperReview title={title} score={corrected.reduce((n, q) => n + q.earned, 0)} max={corrected.reduce((n, q) => n + q.points, 0)} questions={corrected} notebookHref="/demo/practice" />;
}
