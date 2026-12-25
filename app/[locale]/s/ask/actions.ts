"use server";

import { revalidatePath } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { z } from "zod";
import { result, type ActionResult } from "@/lib/action-result";
import { requireRole } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";

const question = z.object({ body: z.string().trim().min(1).max(1000), lesson: z.union([z.uuid(), z.literal("")]) });

export async function askQuestion(form: FormData): Promise<ActionResult> {
  await requireRole("student", await getLocale());
  const parsed = question.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("ask_question", { p_body: parsed.data.body, p_lesson: parsed.data.lesson || null });
  if (data === "limited") return { ok: false, notice: (await getTranslations("ask"))("limited") };
  revalidatePath("/[locale]/s/ask", "page");
  return result(error, "ask");
}

/** The page was really opened, so its answers count as read. No refresh: the new ones stay marked while the student reads. */
export async function seeAnswers(): Promise<void> {
  await requireRole("student", await getLocale());
  const supabase = await createClient();
  const { error } = await supabase.rpc("see_answers");
  if (error) console.error("[ask]", error.message);
}
