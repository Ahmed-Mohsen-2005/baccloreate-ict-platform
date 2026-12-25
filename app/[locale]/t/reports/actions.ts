"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { z } from "zod";
import { result, type ActionResult } from "@/lib/action-result";
import { requireRole } from "@/lib/auth/viewer";
import { keyHash, reportKey } from "@/lib/codes";
import { serverEnv } from "@/lib/env";
import { loadRoster } from "@/lib/quiz-data";
import { loadFacts, weekRange } from "@/lib/report-data";
import { createClient } from "@/lib/supabase/server";
import { addDays, draftReport, reportWeek, withNote } from "@/lib/weekly-report";

const DAY = 24 * 3600_000;
const LINK_DAYS = 14;

/** Drafts for every active student. Reports already sent stay as the parent saw them; edited words are never replaced. */
export async function prepareReports(form: FormData): Promise<ActionResult> {
  await requireRole("teacher", await getLocale());
  const now = new Date();
  const week = String(form.get("week"));
  const current = reportWeek(now);
  if (week !== current && week !== addDays(current, -7)) return { ok: false };
  const supabase = await createClient();
  const { from, to } = weekRange(week);

  const roster = await loadRoster(supabase);
  const [facts, existing, genders, notes] = await Promise.all([
    loadFacts(supabase, roster, week, now),
    supabase.from("weekly_reports").select("student_id, sent_at, edited, strength, improve, home_action").eq("week_start", week),
    supabase.from("students").select("id, gender"),
    supabase.from("feedback").select("student_id, strength, improve, home_action").neq("audience", "private").gte("created_at", from).lt("created_at", to).order("created_at", { ascending: false }),
  ]);
  const failure = existing.error ?? genders.error ?? notes.error;
  if (failure) return result(failure, "reports");

  const pepper = serverEnv().CODE_PEPPER;
  const rows = roster.flatMap((s) => {
    const old = existing.data!.find((r) => r.student_id === s.id);
    if (old?.sent_at) return [];
    const own = facts.get(s.id)!;
    const text = old?.edited
      ? { strength: old.strength, improve: old.improve, home_action: old.home_action }
      : (({ homeAction, ...d }) => ({ ...d, home_action: homeAction }))(withNote(draftReport(own, genders.data!.find((g) => g.id === s.id)?.gender ?? null), notes.data!.find((n) => n.student_id === s.id)));
    return [{ student_id: s.id, week_start: week, facts: own, ...text, key_hash: keyHash(reportKey(s.id, week, pepper)), key_expires_at: new Date(now.getTime() + LINK_DAYS * DAY).toISOString() }];
  });
  const { error } = rows.length ? await supabase.from("weekly_reports").upsert(rows, { onConflict: "student_id,week_start" }) : { error: null };
  revalidatePath("/[locale]/t/reports", "page");
  return result(error, "reports");
}

const words = z.string().trim().max(500);
const report = z.object({ id: z.uuid(), strength: words, improve: words, homeAction: words });

export async function saveReport(input: z.input<typeof report>): Promise<ActionResult> {
  await requireRole("teacher", await getLocale());
  const parsed = report.safeParse(input);
  if (!parsed.success) return { ok: false };
  const { id, strength, improve, homeAction } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("weekly_reports").update({ strength, improve, home_action: homeAction, edited: true }).eq("id", id);
  return result(error, "reports");
}

/** Called when the teacher opens WhatsApp for a report. The link's 14 days start again from now. */
export async function markReportSent(id: string): Promise<ActionResult> {
  await requireRole("teacher", await getLocale());
  const supabase = await createClient();
  const now = Date.now();
  const { error } = await supabase.from("weekly_reports").update({ sent_at: new Date(now).toISOString(), key_expires_at: new Date(now + LINK_DAYS * DAY).toISOString() }).eq("id", z.uuid().parse(id));
  return result(error, "reports");
}
