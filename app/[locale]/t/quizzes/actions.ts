"use server";

import { revalidatePath } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { z } from "zod";
import { result, type ActionResult } from "@/lib/action-result";
import { requireRole } from "@/lib/auth/viewer";
import { cairoToIso } from "@/lib/cairo";
import { createClient } from "@/lib/supabase/server";

const refresh = () => revalidatePath("/[locale]", "layout");
const teacher = async () => requireRole("teacher", await getLocale());

const settings = z.object({
  title: z.string().trim().min(1).max(200),
  kind: z.enum(["quiz", "homework", "exam"]),
  edition: z.enum(["ar", "en"]).nullable(),
  duration_minutes: z.coerce.number().int().min(1).max(300).nullable(),
  shuffle: z.boolean(),
});

export async function createQuiz(form: FormData): Promise<{ ok: boolean; id?: string }> {
  const viewer = await teacher();
  const parsed = z.object({ title: settings.shape.title, kind: settings.shape.kind, grade_level_id: z.uuid() }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false };
  const supabase = await createClient();
  const { data, error } = await supabase.from("quizzes").insert({ ...parsed.data, created_by: viewer.userId }).select("id").single();
  refresh();
  return { ...result(error, "quizzes"), id: data?.id };
}

/** Times, duration and audience. The database moves the deadline of papers that are already open. */
export async function saveQuizSettings(form: FormData): Promise<ActionResult> {
  await teacher();
  const get = (k: string) => String(form.get(k) ?? "").trim();
  const id = z.uuid().parse(form.get("id"));
  const parsed = settings.safeParse({ title: get("title"), kind: get("kind"), edition: get("edition") || null, duration_minutes: get("duration_minutes") || null, shuffle: form.get("shuffle") === "on" });
  const groups = z.array(z.uuid()).max(50).safeParse(form.getAll("groupIds"));
  const opens = get("opens_at") ? cairoToIso(get("opens_at")) : new Date().toISOString();
  const closes = get("closes_at") ? cairoToIso(get("closes_at")) : null;
  if (!parsed.success || !groups.success || !opens || (get("closes_at") && !closes) || (closes && closes <= opens)) return { ok: false };
  const supabase = await createClient();
  const { data: before } = await supabase.from("quizzes").select("results_released_at").eq("id", id).maybeSingle();
  if (!before || before.results_released_at) return { ok: false };
  // Narrow the audience first: a half-finished save must never show the quiz to a group that was left out.
  if (groups.data.length) {
    const { error } = await supabase.from("quiz_groups").upsert(groups.data.map((group_id) => ({ quiz_id: id, group_id })), { onConflict: "quiz_id,group_id", ignoreDuplicates: true });
    if (error) return result(error, "quizzes");
  }
  let drop = supabase.from("quiz_groups").delete().eq("quiz_id", id);
  if (groups.data.length) drop = drop.not("group_id", "in", `(${groups.data.join(",")})`);
  const { error: dropError } = await drop;
  if (dropError) return result(dropError, "quizzes");
  const { error } = await supabase.from("quizzes").update({ ...parsed.data, opens_at: opens, closes_at: closes }).eq("id", id);
  refresh();
  return result(error, "quizzes");
}

const items = z.object({ id: z.uuid(), items: z.array(z.object({ id: z.uuid(), points: z.number().min(0.25).max(100) })).max(150) });

export async function saveQuizQuestions(raw: z.input<typeof items>): Promise<ActionResult> {
  await teacher();
  const parsed = items.safeParse(raw);
  if (!parsed.success) return { ok: false };
  const { id, items: rows } = parsed.data;
  const supabase = await createClient();
  let drop = supabase.from("quiz_questions").delete().eq("quiz_id", id);
  if (rows.length) drop = drop.not("question_id", "in", `(${rows.map((r) => r.id).join(",")})`);
  const { error: dropError } = await drop;
  if (dropError) return result(dropError, "quizzes");
  const { error } = rows.length
    ? await supabase.from("quiz_questions").upsert(rows.map((r, position) => ({ quiz_id: id, question_id: r.id, position, points: r.points })), { onConflict: "quiz_id,question_id" })
    : { error: null };
  refresh();
  return result(error, "quizzes");
}

export async function publishQuiz(form: FormData): Promise<ActionResult> {
  await teacher();
  const id = z.uuid().parse(form.get("id"));
  const supabase = await createClient();
  const { count } = await supabase.from("quiz_questions").select("question_id", { count: "exact", head: true }).eq("quiz_id", id);
  if (!count) return { ok: false };
  const { error } = await supabase.from("quizzes").update({ published_at: new Date().toISOString() }).eq("id", id).is("published_at", null);
  refresh();
  return result(error, "quizzes");
}

/** Only possible while nobody has started: a student's paper is never thrown away. */
export async function deleteQuiz(form: FormData): Promise<ActionResult> {
  await teacher();
  const supabase = await createClient();
  const { error } = await supabase.from("quizzes").delete().eq("id", z.uuid().parse(form.get("id")));
  refresh();
  return result(error, "quizzes");
}

export async function releaseQuiz(form: FormData): Promise<ActionResult> {
  await teacher();
  const supabase = await createClient();
  const { data: shown, error } = await supabase.rpc("release_quiz", { p_quiz: z.uuid().parse(form.get("id")) });
  refresh();
  if (!error && !shown) return { ok: true, notice: (await getTranslations("teacher.quizzes"))("gradeFirst") };
  return result(error, "quizzes");
}

export async function gradeAnswer(form: FormData): Promise<ActionResult> {
  await teacher();
  const parsed = z.object({ id: z.uuid(), points: z.coerce.number().min(0).max(100), note: z.string().trim().max(500) }).safeParse({ id: form.get("id"), points: form.get("points") || undefined, note: form.get("note") ?? "" });
  if (!parsed.success) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.rpc("grade_answer", { p_answer: parsed.data.id, p_points: parsed.data.points, p_note: parsed.data.note });
  refresh();
  return result(error, "quizzes");
}
