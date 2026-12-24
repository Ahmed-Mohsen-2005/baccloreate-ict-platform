"use client";

import { useState } from "react";
import { PracticeRunner } from "@/components/practice/practice-runner";
import { cairoTomorrow } from "../tomorrow";
import { isRight, type DemoQuestion } from "../questions";

export function DemoPractice({ questions, title }: { questions: DemoQuestion[]; title: string }) {
  const [round, setRound] = useState(0);
  return (
    <PracticeRunner
      key={round} questions={questions} title={title} backHref="/demo" notebookHref="/demo/practice" again={() => setRound((n) => n + 1)}
      check={async (id, r) => { const q = questions.find((x) => x.id === id)!; const right = isRight(q, r); return { right, answer: q.answer, explanation: q.explanation, dueOn: right ? null : cairoTomorrow() }; }}
      guess={async () => true}
    />
  );
}
