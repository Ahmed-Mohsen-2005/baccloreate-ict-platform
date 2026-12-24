import type { AnswerKey, PaperQuestion, QuestionFace } from "@/lib/questions";

/** Questions written for the prototype only. The real bank is filled by the teachers. */
export type DemoQuestion = QuestionFace & { answer: AnswerKey; explanation: string };
type Raw = { type: QuestionFace["type"]; stem: string; options?: string[]; answer: AnswerKey; why: string };

const AR: Raw[] = [
  { type: "mcq", stem: "بعتّ رسالة لزميلك متشفّرة بالـ public key بتاعه. مين يقدر يقراها؟", options: ["أي حد معاه الـ public key", "زميلك بس، بالـ private key بتاعه", "إنت بس", "السيرفر اللي وصّلها"], answer: { correct: [1] }, why: "اللي اتقفل بالـ public key مابيتفتحش غير بالـ private key، وده مع زميلك لوحده. الـ public key معاه الكل، بس بيقفل ومابيفتحش." },
  { type: "mcq", stem: "الموقع بيخزّن كلمة السر كـ hash. ليه مش بيشفّرها بدل كده؟", options: ["عشان الـ hash أسرع في الكتابة", "عشان الـ hash مابيرجعش للأصل حتى لو اتسرق", "عشان التشفير مابيشتغلش على النصوص"], answer: { correct: [1] }, why: "التشفير بيترجع لو المفتاح اتسرق. الـ hash اتجاه واحد، فالموقع بيقارن من غير ما يعرف كلمة السر نفسها." },
  { type: "multi", stem: "أنهي حاجتين مع بعض يعتبروا two-factor authentication؟", options: ["كلمة السر", "كلمة سر تانية", "كود بيوصل على موبايلك"], answer: { correct: [0, 2] }, why: "لازم نوعين مختلفين: حاجة تعرفها وحاجة معاك. كلمتين سر الاتنين من نفس النوع." },
  { type: "fill", stem: "لو كل حرف اتحرك 3 خطوات لقدام، كلمة CAT هتبقى إيه؟", answer: { accept: ["FDW"] }, why: "C بعدها بـ 3 تبقى F، و A تبقى D، و T تبقى W." },
];
const EN: Raw[] = [
  { type: "mcq", stem: "You encrypt a message with your classmate's public key. Who can read it?", options: ["Anyone who has the public key", "Only your classmate, with their private key", "Only you", "The server that delivered it"], answer: { correct: [1] }, why: "What a public key locks, only the matching private key opens, and only your classmate has it. Everyone can have the public key, but it locks and never opens." },
  { type: "mcq", stem: "A site stores passwords as hashes. Why not encrypt them instead?", options: ["A hash is quicker to type", "A hash can't be turned back, even if it is stolen", "Encryption doesn't work on text"], answer: { correct: [1] }, why: "Encryption can be reversed if the key is stolen. A hash goes one way, so the site compares hashes without knowing the password itself." },
  { type: "multi", stem: "Which two together count as two-factor authentication?", options: ["A password", "A second password", "A code sent to your phone"], answer: { correct: [0, 2] }, why: "It takes two different kinds: something you know and something you have. Two passwords are the same kind." },
  { type: "fill", stem: "If every letter moves 3 steps forward, what does CAT become?", answer: { accept: ["FDW"] }, why: "3 after C is F, A becomes D, and T becomes W." },
];

export function getDemoQuestions(locale: string): DemoQuestion[] {
  const ar = locale === "ar";
  return (ar ? AR : EN).map((q, n) => ({ id: `demo-${n}`, type: q.type, stem: q.stem, lessonId: "2-1", dir: ar ? "rtl" : "ltr", options: (q.options ?? []).map((text, i) => ({ i, text })), answer: q.answer, explanation: q.why }));
}
export const asPaper = (questions: DemoQuestion[]): PaperQuestion[] => questions.map((q) => ({ id: q.id, type: q.type, stem: q.stem, lessonId: q.lessonId, dir: q.dir, options: q.options, points: q.type === "multi" ? 2 : 1, response: null }));

export function isRight(q: DemoQuestion, r: PaperQuestion["response"]): boolean {
  if (!r) return false;
  if ("pick" in r) return [...r.pick].sort().join() === [...(q.answer.correct ?? [])].sort().join();
  return (q.answer.accept ?? []).some((a) => a.toLowerCase() === r.text.trim().toLowerCase());
}
