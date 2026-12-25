"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { z } from "zod";
import { result, type ActionResult } from "@/lib/action-result";
import { requireRole } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";
import { writtenLessons } from "./load";

const refresh = () => { revalidatePath("/[locale]/t/lessons", "layout"); revalidatePath("/[locale]/s", "layout"); };

/** Publishes exactly the version the teacher had on screen; if the content changed since, nothing is published. */
export async function publishLesson(form: FormData): Promise<ActionResult> {
  const viewer = await requireRole("teacher", await getLocale());
  const parsed = z.object({ id: z.uuid(), version: z.string().regex(/^[0-9a-z]{1,16}$/) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false };
  if (!(await writtenLessons()).some((l) => l.lesson.id === parsed.data.id && l.version === parsed.data.version)) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.from("interactive_lessons").upsert({ lesson_id: parsed.data.id, version: parsed.data.version, published_at: new Date().toISOString(), published_by: viewer.userId });
  refresh();
  return result(error, "lessons.publish");
}

export async function hideLesson(form: FormData): Promise<ActionResult> {
  await requireRole("teacher", await getLocale());
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.from("interactive_lessons").delete().eq("lesson_id", id.data);
  refresh();
  return result(error, "lessons.hide");
}
