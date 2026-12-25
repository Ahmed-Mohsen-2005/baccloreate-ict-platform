"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/viewer";
import type { Json } from "@/lib/db/types";
import type { QuizClock } from "@/components/practice/quiz-runner";
import { loadBatch, loadPaper } from "@/lib/practice-data";
import type { Checked, QuestionFace, QuestionResponse } from "@/lib/questions";
import { createClient } from "@/lib/supabase/server";

const response = z.union([z.object({ pick: z.array(z.number().int().min(0).max(9)).max(6) }), z.object({ text: z.string().max(3000) })]);
const student = async () => { await requireRole("student", await getLocale()); return createClient(); };

/** Null means "could not check": the screen keeps the answer and offers to try again. */
export async function checkAnswer(id: string, value: QuestionResponse): Promise<Checked | null> {
  const supabase = await student();
  const parsed = z.object({ id: z.uuid(), value: response }).safeParse({ id, value });
  if (!parsed.success) return null;
  const { data, error } = await supabase.rpc("answer_practice", { p_question: parsed.data.id, p_response: parsed.data.value });
  if (error) console.error("[practice] answer:", error.message);
  return error ? null : (data as unknown as Checked);
}

export async function flagGuess(id: string): Promise<boolean> {
  const supabase = await student();
  const { error } = await supabase.rpc("flag_guess", { p_question: z.uuid().parse(id) });
  if (error) console.error("[practice] guess:", error.message);
  return !error;
}

export async function rateTerm(id: string, knew: boolean): Promise<boolean> {
  const supabase = await student();
  const { error } = await supabase.rpc("rate_term", { p_term: z.uuid().parse(id), p_knew: z.boolean().parse(knew) });
  if (error) console.error("[practice] term:", error.message);
  return !error;
}

export async function startQuiz(form: FormData): Promise<{ ok: boolean }> {
  const supabase = await student();
  const { error } = await supabase.rpc("start_quiz", { p_quiz: z.uuid().parse(form.get("id")) });
  if (error) console.error("[quiz] start:", error.message);
  revalidatePath("/[locale]/s", "layout");
  return { ok: !error };
}

export type SaveOutcome = "saved" | "closed" | "failed";
/** "closed": time was up or the paper was already in, so some of these answers do not count and trying again cannot help. */
export async function saveAnswers(quizId: string, answers: Record<string, QuestionResponse | null>, submit: boolean): Promise<SaveOutcome> {
  const supabase = await student();
  const parsed = z.object({ quizId: z.uuid(), answers: z.record(z.uuid(), response.nullable()), submit: z.boolean() }).safeParse({ quizId, answers, submit });
  if (!parsed.success) return "failed";
  const { data: complete, error } = await supabase.rpc("save_answers", { p_quiz: quizId, p_answers: parsed.data.answers as Json, p_submit: submit });
  if (!error) {
    if (!submit) return "saved";
    // Refreshing now would replace the screen that tells the student what arrived too late.
    if (!complete) return "closed";
    revalidatePath("/[locale]/s", "layout");
    return "saved";
  }
  if (/quiz_(closed|submitted)/.test(error.message)) return "closed";
  console.error("[quiz] save:", error.message);
  return "failed";
}

/** The server's clock for an open paper. Null: could not ask. */
export async function quizClock(quizId: string): Promise<QuizClock | null> {
  const supabase = await student();
  const paper = await loadPaper(supabase, z.uuid().parse(quizId)).catch((e: Error) => { console.error("[quiz] clock:", e.message); return null; });
  if (!paper) return null;
  return paper.state === "open" ? { open: true, now: paper.now, deadlineAt: paper.deadlineAt } : { open: false, now: "", deadlineAt: null };
}

export async function moreQuestions(lessons: string[] | null, due: boolean): Promise<QuestionFace[] | null> {
  const supabase = await student();
  return loadBatch(supabase, z.array(z.uuid()).max(60).nullable().parse(lessons), z.boolean().parse(due), 10).catch((e: Error) => { console.error("[practice]", e.message); return null; });
}
