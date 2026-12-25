"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { z } from "zod";
import { result, type ActionResult } from "@/lib/action-result";
import { requireRole } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";

/** Parent confirms consent for one of their children (§9 Q5). The database checks the family link. */
export async function confirmConsent(formData: FormData): Promise<ActionResult> {
  await requireRole("parent", await getLocale());
  const studentId = z.uuid().parse(formData.get("student_id"));
  const supabase = await createClient();
  const { error } = await supabase.rpc("confirm_consent", { p_student_id: studentId });
  revalidatePath("/[locale]/p", "page");
  return result(error, "consent");
}

/** "I've read it", with an optional reply. The database checks the feedback is about the parent's own child. */
export async function acknowledgeFeedback(form: FormData): Promise<{ ok: boolean }> {
  await requireRole("parent", await getLocale());
  const parsed = z.object({ feedback_id: z.uuid(), reply: z.string().max(500) }).safeParse({ feedback_id: form.get("feedback_id"), reply: String(form.get("reply") ?? "") });
  if (!parsed.success) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.rpc("acknowledge_feedback", { p_feedback_id: parsed.data.feedback_id, p_reply: parsed.data.reply });
  if (error) console.error("[feedback] acknowledge failed:", error.message);
  return { ok: !error };
}

const absence = z.object({ student_id: z.uuid(), starts_at: z.iso.datetime({ offset: true }), reason: z.string().max(300) });
const readAbsence = (form: FormData) => absence.safeParse({ student_id: form.get("student_id"), starts_at: form.get("starts_at"), reason: String(form.get("reason") ?? "") });

/** Tells the teachers before the class that the child will be away. */
export async function notifyAbsence(form: FormData): Promise<ActionResult> {
  await requireRole("parent", await getLocale());
  const input = readAbsence(form);
  if (!input.success) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.rpc("notify_absence", { p_student: input.data.student_id, p_starts_at: input.data.starts_at, p_reason: input.data.reason });
  return result(error, "absence");
}
export async function withdrawAbsence(form: FormData): Promise<ActionResult> {
  await requireRole("parent", await getLocale());
  const input = readAbsence(form);
  if (!input.success) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.rpc("withdraw_absence", { p_student: input.data.student_id, p_starts_at: input.data.starts_at });
  return result(error, "absence");
}
