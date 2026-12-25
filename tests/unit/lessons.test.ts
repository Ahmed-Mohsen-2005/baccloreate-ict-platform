import { describe, expect, it } from "vitest";
import { FALLBACK_CURRICULUM } from "@/content/curriculum-fallback";
import { INTERACTIVE_LESSONS, findLesson, lessonVersion } from "@/content/lessons";
import { studentTask } from "@/lib/student-task";

/** Every bilingual pair anywhere in a lesson. */
function pairs(v: unknown): { ar: unknown; en: unknown }[] {
  if (Array.isArray(v)) return v.flatMap(pairs);
  if (!v || typeof v !== "object") return [];
  const o = v as Record<string, unknown>;
  return "ar" in o && "en" in o && typeof o.ar === "string" ? [{ ar: o.ar, en: o.en }] : Object.values(o).flatMap(pairs);
}

describe.each(INTERACTIVE_LESSONS.map((l) => [l.code, l] as const))("interactive lesson %s", (_, lesson) => {
  it("belongs to a real lesson", () => {
    expect(FALLBACK_CURRICULUM.find((g) => g.code === lesson.grade)?.units.some((u) => u.lessons.some((l) => l.code === lesson.code))).toBe(true);
  });
  it("follows the template: something to try, a trap, quick questions, then the story", () => {
    expect(lesson.steps.slice(-3).map((s) => s.activity.kind)).toEqual(["trap", "quiz", "story"]);
    expect(lesson.steps.length).toBeGreaterThanOrEqual(6);
    expect(new Set(lesson.steps.map((s) => s.id)).size).toBe(lesson.steps.length);
  });
  it("is complete in both languages", () => {
    for (const p of pairs(lesson)) { expect(p.ar).toBeTruthy(); expect(p.en).toBeTruthy(); }
  });
  it("has answers that exist and can be finished", () => {
    for (const { activity: a } of lesson.steps) {
      if (a.kind === "quiz") for (const q of a.questions) expect(q.options[q.answer]).toBeDefined();
      if (a.kind === "match") for (const i of a.items) expect(a.targets.map((t) => t.id)).toContain(i.target);
      if (a.kind === "incident") {
        expect(a.stages).toHaveLength(a.done + a.steps.length);
        for (const s of a.steps) expect(s.options[s.answer]!.spreads).toBeFalsy();
      }
      if (a.kind === "risk") {
        const sizes = a.risks.map((r) => r.impact * r.likelihood);
        expect(new Set(sizes).size).toBe(sizes.length); // one correct order only
      }
    }
  });
});

describe("approval", () => {
  it("changes the version when any word changes", () => {
    const lesson = findLesson("g11", "2-2")!;
    const edited = structuredClone(lesson);
    edited.steps[0]!.title.ar += ".";
    expect(lessonVersion(edited)).not.toBe(lessonVersion(lesson));
    expect(lessonVersion(structuredClone(lesson))).toBe(lessonVersion(lesson));
    expect(new Set(INTERACTIVE_LESSONS.map(lessonVersion)).size).toBe(INTERACTIVE_LESSONS.length);
  });
  it("offers an unfinished lesson after due mistakes and before new questions", () => {
    const base = { quizzes: [], due: 0, play: { id: "x", minutes: 12 }, lesson: { id: "x", left: 3 }, now: new Date(0) };
    expect(studentTask(base)?.kind).toBe("play");
    expect(studentTask({ ...base, due: 2 })?.kind).toBe("mistakes");
    expect(studentTask({ ...base, play: null })?.kind).toBe("lesson");
  });
});
