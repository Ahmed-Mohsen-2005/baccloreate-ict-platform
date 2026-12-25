import type { Edition, QuestionType } from "@/lib/db/types";
import { toWesternDigits } from "@/lib/digits";

/** Shapes shared by practice, quizzes and the question bank. The database functions in migration 10 produce them. */
export type AnswerKey = { correct?: number[]; accept?: string[] };
export type QuestionResponse = { pick: number[] } | { text: string };
export type QuestionFace = { id: string; type: QuestionType; stem: string; lessonId: string; dir: "rtl" | "ltr"; options: { i: number; text: string }[] };
export type Mistake = QuestionFace & { answer: AnswerKey; explanation: string | null; box: number; dueOn: string; wrong: number };
export type Checked = { right: boolean; answer: AnswerKey; explanation: string | null; dueOn: string | null };
export type PaperQuestion = QuestionFace & {
  points: number; response: QuestionResponse | null;
  /** Present only after the teacher released the results. */
  answer?: AnswerKey; explanation?: string | null; earned?: number | null; right?: boolean | null; note?: string | null;
  /** The same question is in another quiz whose results are not out, so its correction waits. */
  held?: boolean;
};
export type Paper =
  | { state: "waiting"; submittedAt: string }
  | { state: "open" | "released"; now: string; deadlineAt: string | null; submittedAt: string | null; score: number | null; maxScore: number | null; questions: PaperQuestion[] };

export const isBlank = (r: QuestionResponse | null | undefined) => !r || ("pick" in r ? r.pick.length === 0 : r.text.trim() === "");

/** The bank stores options and keys as JSON; anything unexpected reads as empty rather than crashing the page. */
export const readOptions = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);
export function readKey(v: unknown): AnswerKey {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return {
    ...(Array.isArray(o.correct) ? { correct: o.correct.map(Number) } : {}),
    ...(Array.isArray(o.accept) ? { accept: o.accept.map(String) } : {}),
  };
}

// ───────────── the teacher's quiz file ─────────────
export const FILE_COLUMNS = ["Question Text", "Question Type", "Option 1", "Option 2", "Option 3", "Option 4", "Option 5", "Correct Answer", "Time in seconds", "Image Link", "Answer explanation"] as const;
const TYPE_NAMES: Record<QuestionType, string> = { mcq: "Multiple Choice", multi: "Checkbox", fill: "Fill-in-the-Blank", open: "Open-Ended" };

export type QuestionDraft = { row: number; type: QuestionType; stem: string; options: string[]; answer: AnswerKey; explanation: string; seconds: number };
export type FileIssue = { row: number; code: "noText" | "type" | "fewOptions" | "noAnswer" | "answerRange" | "oneAnswer" | "gap" | "tooLong" | "image" | "seconds"; value?: string; blocking: boolean };
export type QuestionFile = { drafts: QuestionDraft[]; issues: FileIssue[]; missing: string[]; edition: Edition };

const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

function readType(raw: string): QuestionType | null {
  const k = key(raw);
  return (Object.keys(TYPE_NAMES) as QuestionType[]).find((t) => key(TYPE_NAMES[t]) === k) ?? null;
}

/** Reads rows in the format the teacher already uses. A row with a blocking problem is reported and left out. */
export function readQuestionFile(headers: string[], records: Record<string, unknown>[]): QuestionFile {
  const real = new Map(headers.map((h) => [key(h), h]));
  const missing = FILE_COLUMNS.slice(0, 2).filter((c) => !real.has(key(c)));
  const drafts: QuestionDraft[] = [];
  const issues: FileIssue[] = [];
  let arabic = 0;

  if (missing.length === 0)
    records.forEach((record, index) => {
      const row = index + 2; // the header is row 1
      const cell = (c: string) => String(record[real.get(key(c)) ?? ""] ?? "").trim();
      const cells = [1, 2, 3, 4, 5].map((n) => cell(`Option ${n}`));
      const stem = cell("Question Text");
      if (!stem && !cells.some(Boolean)) return;
      const block = (code: FileIssue["code"], value?: string) => void issues.push({ row, code, value, blocking: true });
      if (!stem) return block("noText");
      if (stem.length > 3000 || cell("Answer explanation").length > 3000) return block("tooLong");
      const type = readType(cell("Question Type"));
      if (!type) return block("type", cell("Question Type"));

      const last = cells.findLastIndex(Boolean) + 1;
      const options = type === "mcq" || type === "multi" ? cells.slice(0, last) : [];
      const answerCell = toWesternDigits(cell("Correct Answer"));
      let answer: AnswerKey = {};
      if (type === "mcq" || type === "multi") {
        // An empty option in the middle would shift the numbers in "Correct Answer".
        if (options.some((o) => !o)) return block("gap");
        if (options.length < 2) return block("fewOptions");
        const numbers = answerCell.split(/[,،;\s]+/).filter(Boolean).map(Number);
        if (numbers.length === 0) return block("noAnswer");
        if (numbers.some((n) => !Number.isInteger(n) || n < 1 || n > options.length)) return block("answerRange", answerCell);
        const correct = [...new Set(numbers)].sort((a, b) => a - b).map((n) => n - 1);
        if (type === "mcq" && correct.length > 1) return block("oneAnswer", answerCell);
        answer = { correct };
      } else if (type === "fill") {
        // The accepted answers may sit in "Correct Answer" (separated by |) or in the option columns.
        const accept = [...new Set([...cell("Correct Answer").split("|"), ...cells].map((s) => s.trim()).filter(Boolean))];
        if (accept.length === 0) return block("noAnswer");
        answer = { accept };
      }

      const rawSeconds = Number(toWesternDigits(cell("Time in seconds")) || 60);
      const seconds = Number.isFinite(rawSeconds) ? Math.min(1800, Math.max(5, Math.round(rawSeconds))) : 60;
      if (seconds !== rawSeconds) issues.push({ row, code: "seconds", value: String(seconds), blocking: false });
      if (cell("Image Link")) issues.push({ row, code: "image", blocking: false });
      if (/[\u0600-\u06FF]/.test(stem)) arabic++;
      drafts.push({ row, type, stem, options, answer, explanation: cell("Answer explanation"), seconds });
    });
  return { drafts, issues, missing, edition: arabic * 2 > drafts.length ? "ar" : "en" };
}

/** The same format back out, so a file can be edited in Excel and imported again. */
export function toFileRow(q: { type: QuestionType; stem: string; options: string[]; answer: AnswerKey; explanation: string | null; seconds: number }): (string | number)[] {
  const correct = q.type === "fill" ? (q.answer.accept ?? []).join(" | ") : (q.answer.correct ?? []).map((n) => n + 1).join(",");
  return [q.stem, TYPE_NAMES[q.type], ...[0, 1, 2, 3, 4].map((i) => q.options[i] ?? ""), correct, q.seconds, "", q.explanation ?? ""];
}

// ───────────── key terms ─────────────
export type TermDraft = { term_en: string; definition_en: string; term_ar: string; definition_ar: string };

/** One term per line, pasted from the glossary table (tabs) or typed with "|": Term, English definition, Arabic, Arabic definition. */
export function readTerms(text: string): { terms: TermDraft[]; bad: number[] } {
  const terms: TermDraft[] = [];
  const bad: number[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const [term_en = "", definition_en = "", term_ar = "", definition_ar = ""] = line.split(line.includes("\t") ? "\t" : "|").map((c) => c.trim());
    const ok = term_en && (definition_en || term_ar || definition_ar) && term_en.length <= 200 && term_ar.length <= 200 && definition_en.length <= 1000 && definition_ar.length <= 1000;
    if (ok) terms.push({ term_en, definition_en, term_ar, definition_ar });
    else bad.push(i + 1);
  });
  return { terms, bad };
}

/** "12.50" → 12.5, "7.00" → 7 */
export const tidy = (n: number | string | null | undefined) => Math.round(Number(n ?? 0) * 100) / 100;

/** The quizzes and answers of a paper, seen from the teacher's side: which questions went wrong most. */
export function questionStats(answers: { question_id: string; correct: boolean | null }[]): Map<string, { right: number; total: number }> {
  const stats = new Map<string, { right: number; total: number }>();
  for (const a of answers) {
    if (a.correct === null) continue;
    const s = stats.get(a.question_id) ?? { right: 0, total: 0 };
    stats.set(a.question_id, { right: s.right + Number(a.correct), total: s.total + 1 });
  }
  return stats;
}
