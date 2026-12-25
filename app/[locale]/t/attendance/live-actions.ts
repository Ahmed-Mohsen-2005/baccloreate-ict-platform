"use server";

import { getLocale } from "next-intl/server";
import { z } from "zod";
import type { BankQuestion, LiveInput, LiveRound } from "@/components/app/class/types";
import { result, type ActionResult } from "@/lib/action-result";
import { requireRole } from "@/lib/auth/viewer";
import { readKey, readOptions } from "@/lib/questions";
import { createClient } from "@/lib/supabase/server";

const uuid = z.uuid();
const round = z.object({
  kind: z.enum(["pulse", "question", "exit"]),
  prompt: z.string().trim().min(1).max(500).nullable(),
  options: z.array(z.string().trim().min(1).max(200)).max(6),
  answer: z.number().int().min(0).nullable(),
});

async function teacher() {
  await requireRole("teacher", await getLocale());
  return createClient();
}

/** Every round of this class, newest first, with who answered what. Only teachers can read these rows. */
export async function liveState(sessionId: string): Promise<LiveRound[] | null> {
  const supabase = await teacher();
  const { data: rounds, error } = await supabase.from("live_rounds").select("*").eq("session_id", uuid.parse(sessionId)).order("created_at", { ascending: false });
  if (error) return null;
  if (rounds.length === 0) return [];
  const [answers, students] = await Promise.all([
    supabase.from("live_answers").select("*").in("round_id", rounds.map((r) => r.id)).order("created_at"),
    supabase.from("students").select("id, display_name"),
  ]);
  if (answers.error || students.error) return null;
  const name = new Map(students.data.map((s) => [s.id, s.display_name]));
  return rounds.map((r) => ({
    id: r.id, kind: r.kind, prompt: r.prompt, options: readOptions(r.options), answer: r.answer, open: r.closed_at === null,
    answers: answers.data.filter((a) => a.round_id === r.id).map((a) => ({ name: name.get(a.student_id) ?? "", choice: a.choice, text: a.text })),
  }));
}

/** Opens a round. A class has one at a time, so the one before it closes first. */
export async function startLive(sessionId: string, input: LiveInput): Promise<ActionResult> {
  const supabase = await teacher();
  const parsed = round.safeParse(input);
  if (!parsed.success) return { ok: false };
  const session = uuid.parse(sessionId);
  const closed = await supabase.from("live_rounds").update({ closed_at: new Date().toISOString() }).eq("session_id", session).is("closed_at", null);
  if (closed.error) return result(closed.error, "live");
  const { error } = await supabase.from("live_rounds").insert({ session_id: session, ...parsed.data });
  return result(error, "live");
}

export async function closeLive(id: string): Promise<ActionResult> {
  const supabase = await teacher();
  const { error } = await supabase.from("live_rounds").update({ closed_at: new Date().toISOString() }).eq("id", uuid.parse(id)).is("closed_at", null);
  return result(error, "live");
}

/** Multiple-choice questions of the lesson, to ask with one tap. */
export async function liveBank(lessonId: string): Promise<BankQuestion[] | null> {
  const supabase = await teacher();
  const { data, error } = await supabase.from("questions").select("id, stem, options, answer").eq("lesson_id", uuid.parse(lessonId)).eq("type", "mcq").is("archived_at", null).order("created_at").limit(100);
  if (error) return null;
  // The bank allows 500 characters a choice and 2000 a question; a live round is read on a phone, so only the short ones fit.
  return data.map((q) => ({ id: q.id, stem: q.stem, options: readOptions(q.options), right: readKey(q.answer).correct?.[0] ?? null }))
    .filter((q) => q.stem.length <= 500 && q.options.length <= 6 && q.options.every((o) => o.length <= 200));
}
