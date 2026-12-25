import { formatCode } from "./code-format";

/** WhatsApp click-to-chat link. The text is prefilled; the teacher presses send. */
export function buildWaLink(e164: string, text: string): string {
  const digits = e164.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export type CodeMessageChild = {
  name: string;
  gender: "m" | "f" | null;
  code: string;
};

/** Keeps an English name or a code in its own order inside an Arabic line: without it "68A XH2" can show as "A XH2 68". */
const isolate = (text: string) => `\u2068${text}\u2069`;

/**
 * The Arabic welcome message to a parent: what the platform shows them, how to sign in, and the codes.
 * It names only what the parent page really has; change both together.
 * Copy lives here (not in messages/*.json) because it leaves the app as a WhatsApp text.
 */
export function codesMessage(input: {
  platformName: string;
  children: CodeMessageChild[];
  parentCode: string;
  loginUrl: string;
}): string {
  const { children } = input;
  const platform = !input.platformName ? "منصة البرمجة والذكاء الاصطناعي" : /^(ال)?منصة/.test(input.platformName) ? input.platformName : `منصة ${isolate(input.platformName)}`;
  const one = children.length === 1 ? children[0] : undefined;
  const names = children.map((c) => isolate(c.name)).join(" و");
  const who = one ? `${one.gender === "f" ? "الطالبة" : "الطالب"} ${names}` : names;
  const child = !one ? "أولادكم" : one.gender === "f" ? "بنتكم" : "ابنكم";
  const codes = children.map((c) => `${one ? "" : `${isolate(c.name)}: `}${isolate(formatCode(c.code))}`);
  return [
    `السلام عليكم، أهلاً بحضرتك ولي أمر ${who}.`,
    "",
    `يسعدنا انضمامكم إلى ${platform}. عملنا لحضرتك حساب خاص تتابع منه مستوى ${child} معانا أول بأول.`,
    "",
    "*حضرتك هتقدر تشوف:*",
    "• الحضور والتأخير والغياب، وميعاد الحصة الجاية",
    "• درجات الكويزات والواجبات والامتحانات بعد إعلان النتيجة",
    "• أيام التمرين على المنصة كل أسبوع",
    "• ملاحظات المدرّس: نقط القوة، واللي محتاج يتحسّن، والمطلوب في البيت، وتقدر ترد عليها",
    "",
    "*طريقة الدخول:*",
    "1. افتح اللينك:",
    input.loginUrl,
    `2. اكتب *كود ولي الأمر:* ${isolate(formatCode(input.parentCode))}`,
    "3. اكتب آخر 4 أرقام من رقم الموبايل اللي وصلتك عليه الرسالة دي",
    "",
    one ? `*${one.gender === "f" ? "كود الطالبة" : "كود الطالب"}:* ${codes[0]}` : `*أكواد الطلبة:*\n${codes.join("\n")}`,
    `ده للدخول من حساب ${child}، من نفس اللينك باختيار «طالب».`,
    "",
    "الأكواد دي خاصة بأسرتكم، فبرجاء عدم مشاركتها مع أي حد. ولو احتجت أي مساعدة، رد على الرسالة دي وإحنا معاك.",
    "",
    "مع خالص التحية،",
    `فريق ${platform}`,
  ].join("\n");
}

/** The Arabic feedback message to a parent. Empty parts are left out. The teacher presses send. */
export function feedbackMessage(input: { studentName: string; strength: string | null; improve: string | null; homeAction: string | null; url: string }): string {
  const part = (title: string, body: string | null) => (body?.trim() ? [`*${title}:* ${body.trim()}`] : []);
  return [
    `أهلاً بحضرتك، دي متابعة ${input.studentName} في البرمجة والذكاء الاصطناعي.`,
    "",
    ...part("نقطة قوة", input.strength),
    ...part("محتاج يتحسّن", input.improve),
    ...part("المطلوب في البيت", input.homeAction),
    "",
    `المتابعة كاملة على المنصة: ${input.url}`,
  ].join("\n");
}
