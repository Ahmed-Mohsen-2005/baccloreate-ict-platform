"use server";

import { randomInt } from "node:crypto";
import { getLocale } from "next-intl/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/viewer";
import type { Mark } from "@/components/app/class/types";
import { result, type ActionResult } from "@/lib/action-result";
import type { AttendanceStatus } from "@/lib/db/types";
import { createClient } from "@/lib/supabase/server";

const uuid = z.uuid();
const status = z.enum(["present", "late", "absent"]);

async function guard() {
  const viewer = await requireRole("teacher", await getLocale());
  return { viewer, supabase: await createClient() };
}

/** One tap: sets a student's status for a session (a teacher mark always wins over a self check-in). */
export async function markAttendance(sessionId: string, studentId: string, value: AttendanceStatus): Promise<ActionResult> {
  const { viewer, supabase } = await guard();
  const { error } = await supabase.from("attendance").upsert(
    { session_id: uuid.parse(sessionId), student_id: uuid.parse(studentId), status: status.parse(value), method: "tap", marked_by: viewer.userId, marked_at: new Date().toISOString() },
    { onConflict: "session_id,student_id" },
  );
  return result(error, "attendance");
}

/** Takes marks back (a second tap, or undoing "all present"), as if the student was never marked. */
export async function clearAttendance(sessionId: string, studentIds: string[]): Promise<ActionResult> {
  const { supabase } = await guard();
  const { error } = await supabase.from("attendance").delete().eq("session_id", uuid.parse(sessionId)).in("student_id", z.array(uuid).max(500).parse(studentIds));
  return result(error, "attendance");
}

/** The current marks, so students who check in themselves appear on the teacher's screen. */
export async function sessionMarks(sessionId: string): Promise<({ studentId: string } & Mark)[] | null> {
  const { supabase } = await guard();
  const { data, error } = await supabase.from("attendance").select("student_id, status, method").eq("session_id", uuid.parse(sessionId));
  return error ? null : data.map((m) => ({ studentId: m.student_id, status: m.status, method: m.method }));
}

/** "All present": marks everyone in the group who has no mark yet. Existing marks stay as they are. */
export async function markAllPresent(sessionId: string): Promise<ActionResult> {
  const { viewer, supabase } = await guard();
  const id = uuid.parse(sessionId);
  const { data: session } = await supabase.from("class_sessions").select("group_id").eq("id", id).single();
  if (!session) return { ok: false };

  const [{ data: students, error }, { data: marks }] = await Promise.all([
    supabase.from("students").select("id").eq("group_id", session.group_id).eq("status", "active").is("deleted_at", null),
    supabase.from("attendance").select("student_id").eq("session_id", id),
  ]);
  if (error) return result(error, "attendance");
  const marked = new Set((marks ?? []).map((m) => m.student_id));
  const rows = (students ?? [])
    .filter((s) => !marked.has(s.id))
    .map((s) => ({ session_id: id, student_id: s.id, status: "present" as const, method: "tap" as const, marked_by: viewer.userId }));
  if (rows.length === 0) return { ok: true };
  // A student may check in between the read and this write; their own mark stays.
  const saved = await supabase.from("attendance").upsert(rows, { onConflict: "session_id,student_id", ignoreDuplicates: true });
  return result(saved.error, "attendance");
}

const CODE_TTL_SECONDS = 150;

/** New 4-digit check-in code (also carried by the QR). Valid for a couple of minutes, then the page rotates it. */
export async function rotateCheckinCode(sessionId: string): Promise<{ ok: true; code: string; expiresAt: string } | { ok: false }> {
  const { supabase } = await guard();
  const code = String(randomInt(0, 10000)).padStart(4, "0");
  const expiresAt = new Date(Date.now() + CODE_TTL_SECONDS * 1000).toISOString();
  const { error } = await supabase.from("class_sessions").update({ checkin_code: code, checkin_expires_at: expiresAt }).eq("id", uuid.parse(sessionId));
  return error ? { ok: false } : { ok: true, code, expiresAt };
}

export async function stopCheckin(sessionId: string): Promise<ActionResult> {
  const { supabase } = await guard();
  const { error } = await supabase.from("class_sessions").update({ checkin_code: null, checkin_expires_at: null }).eq("id", uuid.parse(sessionId));
  return result(error, "class");
}

/** Records which lesson the class covered (or clears it). */
export async function setSessionLesson(sessionId: string, lessonId: string | null): Promise<ActionResult> {
  const { supabase } = await guard();
  const { error } = await supabase.from("class_sessions").update({ lesson_id: uuid.nullable().parse(lessonId) }).eq("id", uuid.parse(sessionId));
  return result(error, "class");
}
