import type { SaveFeedback } from "@/components/app/feedback-composer";
import type { ActionResult } from "@/lib/action-result";
import type { AttendanceMethod, AttendanceStatus, MaterialKind } from "@/lib/db/types";

export type Mark = { status: AttendanceStatus | null; method: AttendanceMethod | null };
export type RosterStudent = Mark & { id: string; name: string; noted: boolean; /** The parent said beforehand that the student will be away; the text is the reason, if any. */ excused?: string | null };

export type ClassData = {
  id: string;
  group: string;
  startsAt: string;
  endsAt: string;
  timeZone: string;
  meetUrl: string | null;
  /** Address the QR opens; the code is added at the end. */
  checkinUrl: string;
  lessonId: string | null;
  units: { id: string; title: string; lessons: { id: string; title: string }[] }[];
  materials: { id: string; title: string; kind: MaterialKind; lessonId: string; body: string | null }[];
  students: RosterStudent[];
};

export type ClassActions = {
  mark: (sessionId: string, studentId: string, value: AttendanceStatus) => Promise<ActionResult>;
  markAllPresent: (sessionId: string) => Promise<ActionResult>;
  clear: (sessionId: string, studentIds: string[]) => Promise<ActionResult>;
  marks: (sessionId: string) => Promise<({ studentId: string } & Mark)[] | null>;
  setLesson: (sessionId: string, lessonId: string | null) => Promise<ActionResult>;
  rotateCode: (sessionId: string) => Promise<{ ok: true; code: string } | { ok: false }>;
  stopCode: (sessionId: string) => Promise<ActionResult>;
  note: SaveFeedback;
};
