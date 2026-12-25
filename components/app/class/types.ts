import type { SaveFeedback } from "@/components/app/feedback-composer";
import type { ActionResult } from "@/lib/action-result";
import type { AttendanceMethod, AttendanceStatus, LiveKind, MaterialKind } from "@/lib/db/types";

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

export type LiveInput = { kind: LiveKind; prompt: string | null; options: string[]; answer: number | null };
export type LiveRound = LiveInput & { id: string; open: boolean; answers: { name: string; choice: number | null; text: string | null }[] };
export type BankQuestion = { id: string; stem: string; options: string[]; right: number | null };

export type ClassActions = {
  live: {
    state: (sessionId: string) => Promise<LiveRound[] | null>;
    start: (sessionId: string, input: LiveInput) => Promise<ActionResult>;
    close: (id: string) => Promise<ActionResult>;
    bank: (lessonId: string) => Promise<BankQuestion[] | null>;
  };
  mark: (sessionId: string, studentId: string, value: AttendanceStatus) => Promise<ActionResult>;
  markAllPresent: (sessionId: string) => Promise<ActionResult>;
  clear: (sessionId: string, studentIds: string[]) => Promise<ActionResult>;
  marks: (sessionId: string) => Promise<({ studentId: string } & Mark)[] | null>;
  setLesson: (sessionId: string, lessonId: string | null) => Promise<ActionResult>;
  rotateCode: (sessionId: string) => Promise<{ ok: true; code: string } | { ok: false }>;
  stopCode: (sessionId: string) => Promise<ActionResult>;
  note: SaveFeedback;
};
