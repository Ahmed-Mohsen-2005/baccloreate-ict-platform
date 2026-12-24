import { describe, expect, it } from "vitest";
import type { AttendanceStatus } from "@/lib/db/types";
import { attendanceRate, attentionReasons, marksByStudent, urgency } from "@/lib/follow-up";

const now = new Date("2026-12-24T12:00:00Z");
const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000);
const m = (s: string): AttendanceStatus[] => [...s].map((c) => (c === "p" ? "present" : c === "l" ? "late" : "absent"));

describe("attendanceRate", () => {
  it("counts late as attended and returns null with no classes", () => {
    expect(attendanceRate(m("pla"))).toBeCloseTo(2 / 3);
    expect(attendanceRate([])).toBeNull();
  });
});

describe("attentionReasons", () => {
  it("is quiet for a steady student with recent feedback", () => {
    expect(attentionReasons({ marks: m("pppplppp"), lastFeedbackAt: daysAgo(5), now })).toEqual([]);
  });
  it("flags absences in a row, but not one absence", () => {
    expect(attentionReasons({ marks: m("ppppppaa"), lastFeedbackAt: daysAgo(5), now })).toEqual([{ kind: "absentStreak", count: 2 }]);
    expect(attentionReasons({ marks: m("pppppppa"), lastFeedbackAt: daysAgo(5), now })).toEqual([]);
  });
  it("flags low attendance over the last eight classes only", () => {
    expect(attentionReasons({ marks: m("apapapap"), lastFeedbackAt: daysAgo(5), now })).toEqual([{ kind: "lowAttendance", percent: 50 }]);
    expect(attentionReasons({ marks: m("aaaapppppppp"), lastFeedbackAt: daysAgo(5), now })).toEqual([]);
  });
  it("asks for feedback after 30 days, or when there was none, but not for a new student", () => {
    expect(attentionReasons({ marks: m("pppp"), lastFeedbackAt: daysAgo(31), now })).toEqual([{ kind: "noFeedback", days: 31 }]);
    expect(attentionReasons({ marks: m("pppp"), lastFeedbackAt: null, now })).toEqual([{ kind: "noFeedback", days: null }]);
    expect(attentionReasons({ marks: m("ppp"), lastFeedbackAt: null, now })).toEqual([]);
  });
  it("ranks absences above a missing note", () => {
    expect(urgency([{ kind: "absentStreak", count: 2 }])).toBeGreaterThan(urgency([{ kind: "lowAttendance", percent: 60 }, { kind: "noFeedback", days: null }]));
  });
});

describe("marksByStudent", () => {
  it("orders by class time, whatever order rows arrive in", () => {
    const sessions = [{ id: "new", starts_at: "2026-12-20T10:00:00Z" }, { id: "old", starts_at: "2026-12-01T10:00:00+02:00" }];
    const rows = [
      { student_id: "a", session_id: "new", status: "absent" as const },
      { student_id: "a", session_id: "old", status: "present" as const },
      { student_id: "a", session_id: "unknown", status: "late" as const },
    ];
    expect(marksByStudent(rows, sessions).get("a")).toEqual(["present", "absent"]);
  });
});
