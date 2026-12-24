import { caesar } from "./cipher";

/**
 * The landing page's "one word through the curriculum". Pure functions over the visitor's word:
 * it stays in the browser and is never sent or stored.
 */
export const WORD_MAX = 12;
export const JOURNEY_KEY = 3;

const ARABIC = "ابتثجحخدذرزسشصضطظعغفقكلمنهوي";
const FOLD: Record<string, string> = { أ: "ا", إ: "ا", آ: "ا", ى: "ي", ئ: "ي", ؤ: "و", ة: "ه" };

/** Letters, digits and single spaces only; vowel marks and tatweel dropped; at most WORD_MAX characters. */
export function cleanWord(input: string): string {
  const kept = input
    .normalize("NFC")
    .replace(/[\p{M}\u0640]/gu, "")
    .replace(/[^\p{L}\p{N} ]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  return [...kept].slice(0, WORD_MAX).join("").trim();
}

/** Caesar shift for Arabic (28 letters, hamza forms folded) and English. A negative key turns it back. */
export function shiftWord(text: string, key: number): string {
  const arabic = [...text]
    .map((ch) => {
      const i = ARABIC.indexOf(FOLD[ch] ?? ch);
      return i < 0 ? ch : ARABIC[(((i + key) % 28) + 28) % 28]!;
    })
    .join("");
  return caesar(arabic, key);
}

export type Script = "ar" | "en";
export type WordFacts = { letters: number; distinct: number; first: string; script: Script; share: number };

/** What the later units measure. `script` is the majority alphabet and `share` its part of the letters (0.5 to 1). */
export function wordFacts(word: string): WordFacts {
  const chars = [...word.toLowerCase()].filter((c) => c !== " ");
  const arabic = chars.filter((c) => /\p{Script=Arabic}/u.test(c)).length;
  const latin = chars.filter((c) => /\p{Script=Latin}/u.test(c)).length;
  const total = arabic + latin;
  const share = total === 0 ? 0.5 : Math.max(arabic, latin) / total;
  return { letters: chars.length, distinct: new Set(chars).size, first: [...word][0] ?? "", script: arabic >= latin ? "ar" : "en", share };
}

export function alphabet(script: Script): string {
  return script === "ar" ? ARABIC : "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
}

/** Neighbours for the table and the scatter plot: ordinary words, not people. */
export const SAMPLE_WORDS = ["شبكة", "data", "كمبيوتر", "مفتاح", "network", "صورة", "algorithm", "كود"];
