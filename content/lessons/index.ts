import { TLS, FACTORS } from "@/content/https-lesson";
import { lesson as g11x2x1 } from "./g11-2-1";
import { lesson as g11x2x2 } from "./g11-2-2";
import { lesson as g11x2x3 } from "./g11-2-3";
import type { InteractiveLesson } from "./types";

export const INTERACTIVE_LESSONS: InteractiveLesson[] = [g11x2x1, g11x2x2, g11x2x3];

export const findLesson = (grade: string | undefined, code: string | undefined) => INTERACTIVE_LESSONS.find((l) => l.grade === grade && l.code === code) ?? null;

/** A fingerprint of everything the student reads. Change a word and the lesson waits for the teacher again. */
export function lessonVersion(lesson: InteractiveLesson): string {
  const shared = lesson.steps.some((s) => s.activity.kind === "tls") ? [TLS, FACTORS] : [];
  let hash = 0x811c9dc5;
  for (const ch of JSON.stringify([lesson, shared])) hash = Math.imul(hash ^ ch.codePointAt(0)!, 0x01000193) >>> 0;
  return hash.toString(36);
}
