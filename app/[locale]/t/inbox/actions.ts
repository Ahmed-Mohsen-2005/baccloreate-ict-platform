"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { z } from "zod";
import { result, type ActionResult } from "@/lib/action-result";
import { requireRole } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";

const answer = z.object({ id: z.uuid(), answer: z.string().trim().min(1).max(2000) });

/** Answers a question, or changes an answer. Either way the student is told there is something new to read. */
export async function answerQuestion(form: FormData): Promise<ActionResult> {
  await requireRole("teacher", await getLocale());
  const parsed = answer.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.from("student_questions").update({ answer: parsed.data.answer, answered_at: new Date().toISOString(), seen_at: null }).eq("id", parsed.data.id);
  revalidatePath("/[locale]/t", "layout");
  return result(error, "inbox");
}

export async function shareAnswer(form: FormData): Promise<ActionResult> {
  await requireRole("teacher", await getLocale());
  const parsed = answer.extend({ question: z.string().trim().min(1).max(1000) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.rpc("share_answer", { p_id: parsed.data.id, p_question: parsed.data.question, p_answer: parsed.data.answer });
  revalidatePath("/[locale]/t/inbox", "page");
  return result(error, "inbox");
}

export async function unshareAnswer(form: FormData): Promise<ActionResult> {
  await requireRole("teacher", await getLocale());
  const supabase = await createClient();
  const { error } = await supabase.from("shared_answers").delete().eq("id", z.uuid().parse(form.get("id")));
  revalidatePath("/[locale]/t/inbox", "page");
  return result(error, "inbox");
}
