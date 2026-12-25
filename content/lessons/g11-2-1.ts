import { QUIZ } from "@/content/https-lesson";
import type { InteractiveLesson } from "./types";

export const lesson: InteractiveLesson = {
  grade: "g11", code: "2-1", minutes: 12,
  steps: [
    { id: "cipher", title: { ar: "في حد بيقرا رسايلك", en: "Someone is reading your messages" }, activity: { kind: "cipher" } },
    {
      id: "tls", title: { ar: "افتح اتصال آمن", en: "Open a secure connection" }, page: { en: 34, ar: 32 },
      note: { ar: "اللي جرّبته هو الشرح المبسّط في الكتاب الإنجليزي. الكتاب العربي بيقول إن الطرفين بيشتقوا مفاتيح الجلسة (session keys) مع بعض جوه المصافحة. الفكرة واحدة: المفتاح العام بيأمّن الاتفاق، والتشفير المتماثل بيحمي البيانات.", en: "The book notes: this is one way to share a common key. Current versions of TLS use Diffie-Hellman key agreement instead." },
      activity: { kind: "tls" },
    },
    { id: "mfa", title: { ar: "الباسورد اتسرق", en: "The password is stolen" }, page: { en: 35, ar: 33 }, activity: { kind: "mfa" } },
    {
      id: "tools", title: { ar: "كل خطر وله أداته", en: "A tool for each threat" }, page: { en: 36, ar: 34 },
      activity: {
        kind: "match",
        body: { ar: "بتشتري من متجر أونلاين، وفي 4 حاجات ممكن تحصل. اختار الأداة اللي بتحميك من كل واحدة.", en: "You are buying from an online shop, and 4 things could go wrong. Pick the tool that protects you from each." },
        targets: [
          { id: "enc", label: { ar: "التشفير (Encryption)", en: "Encryption" } },
          { id: "sig", label: { ar: "التوقيع الرقمي (Digital signature)", en: "Digital signature" } },
          { id: "cert", label: { ar: "الشهادة الرقمية (Digital certificate)", en: "Digital certificate" } },
          { id: "mfa", label: { ar: "المصادقة متعددة العوامل (MFA)", en: "Multi-factor authentication" } },
        ],
        items: [
          { text: { ar: "حد على نفس الـ Wi-Fi بيحاول يقرا تفاصيل طلبك.", en: "Someone on the same Wi-Fi tries to read your order." }, target: "enc", why: { ar: "التشفير بيخلّي المحتوى مش مفهوم لأي طرف تالت.", en: "Encryption keeps third parties from reading the content." } },
          { text: { ar: "الموقع شكله زي المتجر بالظبط، بس ممكن يكون مزيّف.", en: "The site looks exactly like the shop, but it could be a fake." }, target: "cert", why: { ar: "الشهادة الرقمية بتثبت إن اللي بتكلمه هو المتجر الحقيقي.", en: "The digital certificate proves you are talking to the genuine shop." } },
          { text: { ar: "عنوان التوصيل اتغيّر والطلب في السكة.", en: "The delivery address was changed while the order was on its way." }, target: "sig", why: { ar: "التوقيع الرقمي بيكشف أي تعديل، وكمان اللي وقّع مايقدرش ينكر (non-repudiation).", en: "A digital signature reveals any change, and the signer cannot deny it later (non-repudiation)." } },
          { text: { ar: "الباسورد بتاعك اتسرّب وحد بيجرّب يدخل بيه.", en: "Your password leaked and someone is trying it." }, target: "mfa", why: { ar: "حتى مع الباسورد، هيقف عند العامل التاني اللي معاك إنت.", en: "Even with the password, they stop at the second factor, which you still hold." } },
        ],
      },
    },
    {
      id: "trap", title: { ar: "حاسب تقع فيه", en: "Exam trap" }, page: { en: 35, ar: 33 },
      activity: { kind: "trap", claim: { ar: "حساب عليه باسوردين ورا بعض يبقى عليه multi-factor authentication.", en: "An account with two passwords, one after the other, uses multi-factor authentication." }, truth: false, why: { ar: "الباسوردين الاتنين «حاجة تعرفها» (knowledge)، يعني عامل واحد اتكرر. دي خطوتين، مش عاملين مختلفين.", en: "Both passwords are something you know, so it is one factor used twice. That is two steps, not two different factors." } },
    },
    { id: "quiz", title: { ar: "أسئلة سريعة", en: "Quick questions" }, activity: { kind: "quiz", questions: QUIZ } },
    {
      id: "story", title: { ar: "الدرس كقصة واحدة", en: "The lesson as one story" },
      activity: {
        kind: "story",
        lines: [
          { ar: "فتحت موقع المتجر، فالسيرفر بعت شهادته، والمتصفح اتأكد من الـ CA إنه المتجر الحقيقي.", en: "You opened the shop's site. The server sent its certificate, and the browser checked with the CA that the shop is genuine." },
          { ar: "جوه المصافحة اتفقوا على مفتاح سري بينهم بمساعدة الـ public key، من غير ما حد في النص يعرفه.", en: "The browser made a common key and locked it with the server's public key. Only the server could open it." },
          { ar: "من بعدها كل البيانات مشيت بالتشفير المتماثل (common key)، لأنه أسرع بكتير.", en: "From then on all the data travelled under the common key, because it is much faster." },
          { ar: "دخلت حسابك بالباسورد وكود على موبايلك، فلو الباسورد اتسرّب لوحده مش هينفع.", en: "You signed in with a password and a code on your phone, so a leaked password alone is no use." },
          { ar: "مفيش أداة واحدة بتحمي من كله. الأمان بييجي من إنهم شغالين مع بعض.", en: "No single tool stops everything. Safety comes from using them together." },
        ],
      },
    },
  ],
};
