"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { useToast } from "@/components/app/toast";
import { PracticeRunner } from "@/components/practice/practice-runner";
import type { QuestionFace } from "@/lib/questions";
import { checkAnswer, flagGuess, moreQuestions } from "../actions";

/** Holds the set it opened with: a background refresh of the page must not swap the question being answered. */
export function RunClient({ questions, lessons, due, title }: { questions: QuestionFace[]; lessons: string[] | null; due: boolean; title: string }) {
  const t = useTranslations("practice");
  const toast = useToast();
  const [round, setRound] = useState({ n: 0, questions });
  const again = async () => {
    const more = await moreQuestions(lessons, due).catch(() => null);
    if (more?.length) setRound((r) => ({ n: r.n + 1, questions: more }));
    else toast({ text: t(more ? "noMore" : "checkFailed"), tone: more ? "ok" : "error" });
  };
  return <PracticeRunner key={round.n} questions={round.questions} title={title} check={checkAnswer} guess={flagGuess} backHref="/s/practice" notebookHref="/s/mistakes" again={due ? undefined : () => void again()} />;
}
