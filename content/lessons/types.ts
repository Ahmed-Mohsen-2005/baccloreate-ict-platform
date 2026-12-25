import type { L, Question } from "@/content/https-lesson";

export type { L, Question };
/** One short decision among fixed targets. `facts` are shown as a small card above the choice. */
export type MatchItem = { text: L; facts?: { label: L; value: L }[]; target: string; why: L };
export type Zone = "dmz" | "internal";

export type Activity =
  | { kind: "hook"; body: L; ask: L; options: { text: L; reply: L }[] }
  | { kind: "cipher" }
  | { kind: "tls" }
  | { kind: "mfa" }
  | { kind: "match"; body: L; targets: { id: string; label: L }[]; items: MatchItem[] }
  | { kind: "firewall"; body: L; rules: { from: L; to: L; allow: boolean; right: L; wrong: L }[] }
  | { kind: "zones"; body: L; servers: { id: string; label: L; zone: Zone; wrong: L }[]; safe: L }
  | { kind: "incident"; body: L; stages: L[]; /** Stages already behind us when the story starts. */ done: number; steps: { ask: L; options: { text: L; reply: L; spreads?: boolean }[]; answer: number }[] }
  | { kind: "risk"; body: L; risks: { text: L; impact: 1 | 2 | 3; likelihood: 1 | 2 | 3 }[]; after: L }
  | { kind: "trap"; claim: L; truth: boolean; why: L }
  | { kind: "quiz"; questions: Question[] }
  | { kind: "story"; lines: L[] };

export type Step = {
  id: string;
  title: L;
  /** Printed page in each edition of the textbook, so the teacher can compare. None: a warm-up from outside the book, or questions and a recap of the steps before them. */
  page?: { en: number; ar: number };
  note?: L;
  activity: Activity;
};
/** `grade` and `code` find the lesson in the curriculum tables; its title always comes from there. */
export type InteractiveLesson = { grade: string; code: string; minutes: number; steps: Step[] };
