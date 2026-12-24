import type { AttendanceStatus } from "@/lib/db/types";

/** How many recent classes the attendance signal shows. */
export const SIGNAL_LENGTH = 8;
const DAY = 24 * 3600_000;

export type Reason =
  | { kind: "absentStreak"; count: number }
  | { kind: "lowAttendance"; percent: number }
  | { kind: "noFeedback"; days: number | null };

/** Share of classes attended (late counts as attended), or null when nothing is recorded. */
export function attendanceRate(marks: AttendanceStatus[]): number | null {
  if (marks.length === 0) return null;
  return marks.filter((m) => m !== "absent").length / marks.length;
}

/**
 * Plain, explainable rules for "who needs me today" (no model, no hidden score).
 * `marks` is oldest first. Reasons come back most urgent first; an empty list means all is well.
 */
export function attentionReasons(input: { marks: AttendanceStatus[]; lastFeedbackAt: Date | null; now: Date }): Reason[] {
  const recent = input.marks.slice(-SIGNAL_LENGTH);
  const reasons: Reason[] = [];

  let streak = 0;
  while (streak < recent.length && recent[recent.length - 1 - streak] === "absent") streak++;
  if (streak >= 2) reasons.push({ kind: "absentStreak", count: streak });

  const rate = attendanceRate(recent);
  if (rate !== null && recent.length >= 4 && rate < 0.7) reasons.push({ kind: "lowAttendance", percent: Math.round(rate * 100) });

  // Only once the student has a few classes behind them; a new student needs time first.
  if (input.marks.length >= 4) {
    const days = input.lastFeedbackAt ? Math.floor((input.now.getTime() - input.lastFeedbackAt.getTime()) / DAY) : null;
    if (days === null || days >= 30) reasons.push({ kind: "noFeedback", days });
  }
  return reasons;
}

const WEIGHT: Record<Reason["kind"], number> = { absentStreak: 100, lowAttendance: 50, noFeedback: 1 };

/** Sort key: absences outrank a missing note, longer streaks outrank shorter ones. */
export function urgency(reasons: Reason[]): number {
  return reasons.reduce((sum, r) => sum + WEIGHT[r.kind] + (r.kind === "absentStreak" ? r.count : 0), 0);
}

/** Groups attendance rows by student, ordered oldest first by class time. */
export function marksByStudent(
  rows: { student_id: string; session_id: string; status: AttendanceStatus }[],
  sessions: { id: string; starts_at: string }[],
): Map<string, AttendanceStatus[]> {
  const at = new Map(sessions.map((s) => [s.id, Date.parse(s.starts_at)]));
  const out = new Map<string, AttendanceStatus[]>();
  for (const row of rows.filter((r) => at.has(r.session_id)).sort((a, b) => at.get(a.session_id)! - at.get(b.session_id)!)) {
    out.set(row.student_id, [...(out.get(row.student_id) ?? []), row.status]);
  }
  return out;
}
