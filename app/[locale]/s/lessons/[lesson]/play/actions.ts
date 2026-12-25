"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";

export async function finishLesson(lessonId: string, right: number, total: number): Promise<boolean> {
  await requireRole("student", await getLocale());
  const parsed = z.object({ p_lesson: z.uuid(), p_right: z.number().int().min(0), p_total: z.number().int().min(1).max(20) }).safeParse({ p_lesson: lessonId, p_right: right, p_total: total });
  if (!parsed.success) return false;
  const supabase = await createClient();
  const { error } = await supabase.rpc("finish_lesson", parsed.data);
  if (error) console.error("[lessons] finish:", error.message);
  else revalidatePath("/[locale]/s", "layout");
  return !error;
}
