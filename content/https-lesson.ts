/** Lesson 2-1 (Grade 11): own explanations and questions, following the textbook's scope (HTTPS, MFA, signatures). */
export type L = { ar: string; en: string };
export type Question = { id: string; stem: L; options: L[]; answer: number; why: L };

export const CHALLENGE: Question = {
  id: "daily",
  stem: { ar: "عندك حساب عليه باسورد وسؤال سري. ده يعتبر multi-factor authentication؟", en: "Your account has a password and a secret question. Is that multi-factor authentication?" },
  options: [
    { ar: "أيوه، دول خطوتين", en: "Yes, that's two steps" },
    { ar: "لأ، الاتنين حاجات بتتحفظ", en: "No, both are things you know" },
  ],
  answer: 1,
  why: { ar: "العاملين لازم يكونوا من نوعين مختلفين. الباسورد والسؤال السري الاتنين knowledge.", en: "The factors must be of different types. A password and a secret question are both knowledge." },
};

export const CARDS: { term: string; meaning: L }[] = [
  { term: "Common key", meaning: { ar: "مفتاح واحد بيقفل ويفتح. سريع، بس لازم الطرفين ياخدوه بأمان.", en: "One key locks and unlocks. Fast, but both sides must get it safely." } },
  { term: "Digital certificate", meaning: { ar: "بطاقة هوية الموقع، بتأكدها جهة موثوقة اسمها CA.", en: "A site's ID card, vouched for by a trusted certificate authority." } },
  { term: "Non-repudiation", meaning: { ar: "اللي وقّع مايقدرش ينكر إنه هو اللي بعت.", en: "The signer can't later deny having sent it." } },
];

/** The three TLS stages, each as a decision. `answer` is the index of the right option. */
export const TLS: { title: L; ask: L; options: L[]; answer: number; right: L; wrong: L[] }[] = [
  {
    title: { ar: "الاتصال", en: "Connection" },
    ask: { ar: "السيرفر بعت شهادته. تصدّق أنهي واحدة؟", en: "The server sent its certificate. Which one do you trust?" },
    options: [
      { ar: "shop.example، موقّعة من CA موثوقة", en: "shop.example, signed by a trusted CA" },
      { ar: "shop.example، موقّعة من نفسها", en: "shop.example, signed by itself" },
    ],
    answer: 0,
    right: { ar: "صح. الـ CA هي اللي بتضمن إن الموقع حقيقي، ومع الشهادة وصلك الـ public key بتاعه.", en: "Right. The CA vouches that the site is genuine, and its public key came with the certificate." },
    wrong: [{ ar: "", en: "" }, { ar: "أي حد يقدر يوقّع لنفسه. محتاج جهة موثوقة تشهد.", en: "Anyone can sign for themselves. You need a trusted party to vouch." }],
  },
  {
    title: { ar: "تبادل المفتاح", en: "Key exchange" },
    ask: { ar: "المتصفح عمل common key ولازم يوصّله للسيرفر. يقفله بإيه؟", en: "The browser made a common key and must send it to the server. Lock it with what?" },
    options: [
      { ar: "الـ public key بتاع السيرفر", en: "The server's public key" },
      { ar: "الـ private key بتاع السيرفر", en: "The server's private key" },
      { ar: "يبعته من غير قفل", en: "Send it unlocked" },
    ],
    answer: 0,
    right: { ar: "صح. أي حد يقفل بالـ public key، والسيرفر بس هو اللي يفتح بالـ private key.", en: "Right. Anyone can lock with the public key; only the server can open it with its private key." },
    wrong: [{ ar: "", en: "" }, { ar: "الـ private key سر مابيخرجش من السيرفر أبداً.", en: "The private key is a secret that never leaves the server." }, { ar: "كده المتلصّص خد المفتاح، وهيقرا كل اللي بعده.", en: "Now the eavesdropper has the key and can read everything after it." }],
  },
  {
    title: { ar: "نقل البيانات", en: "Data communication" },
    ask: { ar: "المفتاح بقى مع الطرفين. تنقل البيانات الكبيرة بإيه؟", en: "Both sides have the key. How do you send the bulk of the data?" },
    options: [
      { ar: "public-key cryptography", en: "Public-key cryptography" },
      { ar: "common-key cryptography", en: "Common-key cryptography" },
    ],
    answer: 1,
    right: { ar: "صح. الـ common key أسرع بكتير. الأول للأمان في التبادل، والتاني للسرعة.", en: "Right. The common key is much faster. One gives a safe exchange, the other gives speed." },
    wrong: [{ ar: "آمن، بس بطيء جداً مع البيانات الكبيرة.", en: "Secure, but far too slow for large amounts of data." }, { ar: "", en: "" }],
  },
];

export type FactorType = "knowledge" | "possession" | "biometric";
export const FACTORS: { id: string; type: FactorType; label: L }[] = [
  { id: "password", type: "knowledge", label: { ar: "باسورد", en: "Password" } },
  { id: "pin", type: "knowledge", label: { ar: "رقم سري PIN", en: "PIN" } },
  { id: "otp", type: "possession", label: { ar: "كود على الموبايل", en: "Code on your phone" } },
  { id: "card", type: "possession", label: { ar: "كارت ذكي", en: "Smart card" } },
  { id: "finger", type: "biometric", label: { ar: "بصمة", en: "Fingerprint" } },
  { id: "face", type: "biometric", label: { ar: "الوش", en: "Face" } },
];

export const QUIZ: Question[] = [
  {
    id: "q1",
    stem: { ar: "ليه HTTPS مابيستخدمش public-key لكل البيانات؟", en: "Why doesn't HTTPS use public-key cryptography for all the data?" },
    options: [{ ar: "عشان مش آمن", en: "It isn't secure" }, { ar: "عشان بطيء", en: "It is slow" }, { ar: "عشان محتاج إنترنت", en: "It needs the internet" }],
    answer: 1,
    why: { ar: "هو آمن بس بطيء، فبنستخدمه لتبادل المفتاح بس.", en: "It is secure but slow, so it is used only to exchange the key." },
  },
  {
    id: "q2",
    stem: { ar: "عايز تعرف لو الرسالة اتغيّرت في السكة. تستخدم إيه؟", en: "You want to know if a message was changed on the way. What do you use?" },
    options: [{ ar: "Digital signature", en: "Digital signature" }, { ar: "Encryption بس", en: "Encryption only" }, { ar: "باسورد أطول", en: "A longer password" }],
    answer: 0,
    why: { ar: "التشفير بيخبّي المحتوى، لكن التوقيع هو اللي بيكشف التلاعب.", en: "Encryption hides the content; the signature is what reveals tampering." },
  },
  {
    id: "q3",
    stem: { ar: "أنهي دول multi-factor فعلاً؟", en: "Which of these is really multi-factor?" },
    options: [{ ar: "باسورد + PIN", en: "Password + PIN" }, { ar: "بصمة + وش", en: "Fingerprint + face" }, { ar: "كارت + بصمة", en: "Smart card + fingerprint" }],
    answer: 2,
    why: { ar: "كارت possession وبصمة biometric: نوعين مختلفين.", en: "A card is possession and a fingerprint is biometric: two different types." },
  },
  {
    id: "q4",
    stem: { ar: "مين اللي بيفتح الـ common key بعد ما المتصفح قفله؟", en: "Who can open the common key after the browser locks it?" },
    options: [{ ar: "أي حد معاه الـ public key", en: "Anyone with the public key" }, { ar: "السيرفر بالـ private key", en: "The server, with its private key" }, { ar: "الـ CA", en: "The CA" }],
    answer: 1,
    why: { ar: "الـ public key بيقفل بس. الفتح بالـ private key اللي عند السيرفر.", en: "The public key only locks. Opening needs the server's private key." },
  },
];
