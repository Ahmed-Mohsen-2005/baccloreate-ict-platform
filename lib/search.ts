import { toWesternDigits } from "./digits";

/** Folds the spellings people mix up when typing Arabic names, plus digits, case and spacing. */
export function normaliseSearch(input: string): string {
  return toWesternDigits(input)
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/[ىئ]/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

/** True when every typed word appears somewhere. "010…" also finds the stored "+2010…". */
export function matchesSearch(query: string, fields: (string | null | undefined)[]): boolean {
  const text = normaliseSearch(fields.filter(Boolean).join(" "));
  return normaliseSearch(query)
    .split(" ")
    .every((word) => text.includes(/^0\d{3,}$/.test(word) ? word.slice(1) : word));
}
