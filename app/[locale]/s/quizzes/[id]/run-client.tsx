"use client";

import { QuizRunner } from "@/components/practice/quiz-runner";
import { useRouter } from "@/i18n/navigation";
import type { PaperQuestion } from "@/lib/questions";
import { quizClock, saveAnswers } from "../../practice/actions";

export function QuizClient(props: { quizId: string; owner: string; title: string; questions: PaperQuestion[]; now: string; deadlineAt: string | null }) {
  const router = useRouter();
  return <QuizRunner {...props} save={saveAnswers} onDone={() => router.refresh()} sync={() => quizClock(props.quizId)} />;
}
