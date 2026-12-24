"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { z } from "zod";
import type { FeedbackResult } from "@/components/app/feedback-composer";
import { requireRole } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";

const text = z.string().trim().max(500).transform((v) => v || null);
const rating = z.coerce.number().int().min(1).max(4).nullable();
const schema = z.object({
  student_id: z.uuid(),
  audience: z.enum(["private", "parent", "family"]),
  strength: text,
  improve: text,
  home_action: text,
  understanding: rating,
  participation: rating,
  homework: rating,
});

export async function saveFeedback(form: FormData): Promise<FeedbackResult> {
  const viewer = await requireRole("teacher", await getLocale());
  const parsed = schema.safeParse(Object.fromEntries(Object.keys(schema.shape).map((k) => [k, form.get(k)])));
  if (!parsed.success) return { ok: false, reason: "failed" };
  const row = parsed.data;
  if (!row.strength && !row.improve && !row.home_action) return { ok: false, reason: "empty" };

  const supabase = await createClient();
  const { error } = await supabase.from("feedback").insert({ ...row, created_by: viewer.userId });
  if (error) {
    console.error("[feedback] save failed:", error.message);
    return { ok: false, reason: "failed" };
  }
  revalidatePath("/[locale]/t", "layout");
  return { ok: true };
}
