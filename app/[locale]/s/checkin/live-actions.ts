"use server";

import { getLocale } from "next-intl/server";
import { z } from "zod";
import type { MyLive } from "@/components/app/live-card";
import { requireRole } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";

/** The open round of the student's own class, or null. The database decides which class that is. */
export async function loadLive(): Promise<{ ok: true; round: MyLive | null } | { ok: false }> {
  await requireRole("student", await getLocale());
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_live");
  if (error) {
    console.error("[live]", error.message);
    return { ok: false };
  }
  return { ok: true, round: data as MyLive | null };
}

export async function answerLive(round: string, choice: number | null, text: string | null): Promise<{ ok: boolean }> {
  await requireRole("student", await getLocale());
  const input = z.object({ round: z.uuid(), choice: z.number().int().min(0).max(5).nullable(), text: z.string().max(500).nullable() }).safeParse({ round, choice, text });
  if (!input.success) return { ok: false };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("answer_live", { p_round: input.data.round, p_choice: input.data.choice, p_text: input.data.text });
  if (error) console.error("[live]", error.message);
  return { ok: data === true };
}
