import "server-only";
import type { FeedbackItem } from "@/components/app/feedback-card";
import type { AttendanceStatus, FeedbackReceiptRow, FeedbackRow } from "@/lib/db/types";
import { marksByStudent } from "@/lib/follow-up";
import type { createClient } from "@/lib/supabase/server";
import { buildWaLink, feedbackMessage } from "@/lib/whatsapp";

type Supabase = Awaited<ReturnType<typeof createClient>>;
const WINDOW_DAYS = 60;

/** Attendance of the last 60 days per student, oldest first. RLS decides which students the caller sees. */
export async function loadMarks(supabase: Supabase, now: Date, studentId?: string): Promise<Map<string, AttendanceStatus[]>> {
  const since = new Date(now.getTime() - WINDOW_DAYS * 24 * 3600_000).toISOString();
  let marks = supabase.from("attendance").select("student_id, session_id, status").gte("marked_at", since).order("marked_at", { ascending: false });
  if (studentId) marks = marks.eq("student_id", studentId);
  const [sessions, attendance] = await Promise.all([
    supabase.from("class_sessions").select("id, starts_at").gte("starts_at", since).order("starts_at", { ascending: false }),
    marks,
  ]);
  const failure = sessions.error ?? attendance.error;
  // An empty signal would read as "all is well", so a failed read must not look like no data.
  if (failure) throw new Error(`Could not load attendance: ${failure.message}`);
  return marksByStudent(attendance.data ?? [], sessions.data ?? []);
}

/** Feedback the caller may read, newest first, with its receipts. */
export async function loadFeedback(supabase: Supabase, studentIds: string[], limit = 50): Promise<{ row: FeedbackRow; receipts: FeedbackReceiptRow[] }[]> {
  if (studentIds.length === 0) return [];
  const { data: rows, error } = await supabase.from("feedback").select("*").in("student_id", studentIds).order("created_at", { ascending: false }).limit(limit);
  if (error) {
    console.error("[feedback] could not load:", error.message);
    return [];
  }
  const ids = (rows ?? []).map((r) => r.id);
  const { data: receipts } = ids.length ? await supabase.from("feedback_receipts").select("*").in("feedback_id", ids) : { data: [] as FeedbackReceiptRow[] };
  return (rows ?? []).map((row) => ({ row, receipts: (receipts ?? []).filter((r) => r.feedback_id === row.id) }));
}

export function toFeedbackItem(
  { row, receipts }: { row: FeedbackRow; receipts: FeedbackReceiptRow[] },
  share?: { studentName: string; phones: string[]; url: string },
): FeedbackItem {
  const text = share && row.audience !== "private" ? feedbackMessage({ studentName: share.studentName, strength: row.strength, improve: row.improve, homeAction: row.home_action, url: share.url }) : null;
  return {
    id: row.id,
    createdAt: row.created_at,
    audience: row.audience,
    strength: row.strength,
    improve: row.improve,
    home_action: row.home_action,
    understanding: row.understanding,
    participation: row.participation,
    homework: row.homework,
    receipts: receipts.map((r) => ({ seenAt: r.seen_at, reply: r.reply })),
    whatsapp: text && share ? share.phones.map((p) => buildWaLink(p, text)) : [],
  };
}
