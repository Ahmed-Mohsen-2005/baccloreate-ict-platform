"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { z } from "zod";
import { result, type ActionResult } from "@/lib/action-result";
import { requireRole } from "@/lib/auth/viewer";
import { ImportFileError, parseSpreadsheet } from "@/lib/import/parse";
import { readQuestionFile, readTerms, type QuestionFile } from "@/lib/questions";
import { normaliseSearch } from "@/lib/search";
import { allRows } from "@/lib/supabase/all-rows";
import { createClient } from "@/lib/supabase/server";

const refresh = () => revalidatePath("/[locale]", "layout");
const edition = z.enum(["ar", "en"]);
const answer = z.object({ correct: z.array(z.number().int().min(0).max(5)).max(6).optional(), accept: z.array(z.string().trim().min(1).max(200)).max(20).optional() });
// The database checks once more that the key fits the options (constraint question_answer_ok).
const question = z.object({
  lesson_id: z.uuid(),
  type: z.enum(["mcq", "multi", "fill", "open"]),
  stem: z.string().trim().min(1).max(3000),
  options: z.array(z.string().trim().min(1).max(1000)).max(6),
  answer,
  explanation: z.string().trim().max(3000),
  seconds: z.number().int().min(5).max(1800),
});

export type FileCheck = { status: "idle" } | { status: "fileError"; code: ImportFileError["code"] } | { status: "checked"; key: number; file: QuestionFile };

export async function checkQuestionFile(_prev: FileCheck, form: FormData): Promise<FileCheck> {
  await requireRole("teacher", await getLocale());
  const file = form.get("file");
  if (!(file instanceof File)) return { status: "fileError", code: "empty" };
  try {
    const sheet = await parseSpreadsheet(file);
    return { status: "checked", key: Date.now(), file: readQuestionFile(sheet.headers, sheet.records) };
  } catch (e) {
    if (e instanceof ImportFileError) return { status: "fileError", code: e.code };
    throw e;
  }
}

const batch = z.object({ edition, quizTitle: z.string().trim().max(200).nullable(), rows: z.array(question).min(1).max(500) });
export type ImportResult = { ok: false } | { ok: true; added: number; reused: number; quizId: string | null };

/** Saves the checked rows. A question already in the bank is reused, so importing a file twice does not double it. */
export async function importQuestions(raw: z.input<typeof batch>): Promise<ImportResult> {
  const viewer = await requireRole("teacher", await getLocale());
  const parsed = batch.safeParse(raw);
  if (!parsed.success) return { ok: false };
  const { rows, quizTitle } = parsed.data;
  const supabase = await createClient();
  const lessonIds = [...new Set(rows.map((r) => r.lesson_id))];
  const { data: lessons } = await supabase.from("lessons").select("id, unit_id").in("id", lessonIds);
  const { data: units } = await supabase.from("units").select("id, grade_level_id").in("id", (lessons ?? []).map((l) => l.unit_id));
  const gradeIds = new Set((units ?? []).map((u) => u.grade_level_id));
  if ((lessons ?? []).length !== lessonIds.length || gradeIds.size !== 1) return { ok: false };

  const existing = await allRows((from, to) =>
    supabase.from("questions").select("id, stem, lesson_id, type, options, answer").eq("edition", parsed.data.edition).in("lesson_id", lessonIds).is("archived_at", null).order("id").range(from, to));
  // Two questions may share a sentence ("Which is correct?"), so the choices and the key count too.
  const same = (q: { stem: string; lesson_id: string; type: string; options: unknown; answer: unknown }) =>
    [q.lesson_id, q.type, normaliseSearch(q.stem), JSON.stringify(q.options), JSON.stringify(q.answer)].join("|");
  const known = new Map(existing.map((q) => [same(q), q.id]));
  const fresh = [...new Map(rows.filter((r) => !known.has(same(r))).map((r) => [same(r), r])).values()];
  if (fresh.length) {
    const { data, error } = await supabase
      .from("questions")
      .insert(fresh.map((r) => ({ ...r, explanation: r.explanation || null, edition: parsed.data.edition, created_by: viewer.userId })))
      .select("id, stem, lesson_id, type, options, answer");
    if (error) return result(error, "questions") as ImportResult;
    for (const q of data) known.set(same(q), q.id);
  }

  let quizId: string | null = null;
  if (quizTitle) {
    const { data: quiz, error } = await supabase
      .from("quizzes").insert({ title: quizTitle, grade_level_id: [...gradeIds][0]!, edition: parsed.data.edition, created_by: viewer.userId }).select("id").single();
    const ids = [...new Set(rows.map((r) => known.get(same(r))!))];
    const items = quiz && (await supabase.from("quiz_questions").insert(ids.map((question_id, position) => ({ quiz_id: quiz.id, question_id, position, points: 1 }))));
    if (error || !quiz || items?.error) console.error("[questions] quiz from file:", (error ?? items?.error)?.message);
    else quizId = quiz.id;
  }
  refresh();
  return { ok: true, added: fresh.length, reused: rows.length - fresh.length, quizId };
}

const form = z.object({ id: z.uuid().nullable(), edition, difficulty: z.coerce.number().int().min(1).max(3), practice: z.boolean(), topic_id: z.uuid().nullable(), style_id: z.uuid().nullable() });

export async function saveQuestion(data: FormData): Promise<ActionResult> {
  const viewer = await requireRole("teacher", await getLocale());
  const get = (k: string) => String(data.get(k) ?? "").trim();
  const type = get("type");
  const options = type === "mcq" || type === "multi" ? [0, 1, 2, 3, 4].map((i) => ({ i, text: get(`option-${i}`) })).filter((o) => o.text) : [];
  // Empty boxes are dropped, so the ticked positions are counted again on what is left.
  const ticked = new Set(data.getAll("correct").map(Number));
  const key = type === "fill"
    ? { accept: get("accept").split("|").map((s) => s.trim()).filter(Boolean) }
    : type === "open" ? {} : { correct: options.flatMap((o, n) => (ticked.has(o.i) ? [n] : [])) };
  const q = question.safeParse({ lesson_id: get("lesson_id"), type, stem: get("stem"), options: options.map((o) => o.text), answer: key, explanation: get("explanation"), seconds: Number(get("seconds") || 60) });
  const rest = form.safeParse({ id: get("id") || null, edition: get("edition"), difficulty: get("difficulty"), practice: data.get("practice") === "on", topic_id: get("topic_id") || null, style_id: get("style_id") || null });
  if (!q.success || !rest.success) return { ok: false };
  const { id, ...more } = rest.data;
  const row = { ...q.data, ...more, explanation: q.data.explanation || null };
  const supabase = await createClient();
  const { error } = id ? await supabase.from("questions").update(row).eq("id", id) : await supabase.from("questions").insert({ ...row, created_by: viewer.userId });
  refresh();
  return result(error, "questions");
}

/** Old results still point at the question, so it is put away rather than erased. */
export async function archiveQuestion(data: FormData): Promise<ActionResult> {
  await requireRole("teacher", await getLocale());
  const id = z.uuid().parse(data.get("id"));
  const supabase = await createClient();
  const { error } = await supabase.from("questions").update({ archived_at: new Date().toISOString() }).eq("id", id);
  refresh();
  return result(error, "questions");
}

export async function saveTerms(data: FormData): Promise<ActionResult> {
  await requireRole("teacher", await getLocale());
  const lesson = z.uuid().safeParse(data.get("lesson_id"));
  const { terms, bad } = readTerms(String(data.get("terms") ?? "").slice(0, 100_000));
  if (!lesson.success || bad.length > 0 || terms.length === 0 || terms.length > 300) return { ok: false };
  const rows = [...new Map(terms.map((t) => [t.term_en, t])).values()].map((t) => ({
    lesson_id: lesson.data, term_en: t.term_en, term_ar: t.term_ar || null, definition_en: t.definition_en || null, definition_ar: t.definition_ar || null,
  }));
  const supabase = await createClient();
  const { error } = await supabase.from("terms").upsert(rows, { onConflict: "lesson_id,term_en" });
  refresh();
  return result(error, "terms");
}

export async function deleteTerm(data: FormData): Promise<ActionResult> {
  await requireRole("teacher", await getLocale());
  const supabase = await createClient();
  const { error } = await supabase.from("terms").delete().eq("id", z.uuid().parse(data.get("id")));
  refresh();
  return result(error, "terms");
}
