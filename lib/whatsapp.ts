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

/** The text inside a click-to-chat link, exactly as it was written. */
export const messageOf = (href: string) => new URL(href).searchParams.get("text") ?? "";

/**
 * A line between sections. Some WhatsApp apps drop the line breaks of a prefilled message, and then this is
 * what still separates one section from the next. Plain characters only: emoji can arrive broken the same way.
 * The hidden mark in front keeps the line on the right, like the Arabic around it.
 */
const RULE = ["\u200f━━━━━━━━━━"];

/** Blocks of lines with one empty line between them. Empty blocks are left out. */
const layout = (blocks: string[][]) => blocks.filter((b) => b.length > 0).map((b) => b.join("\n")).join("\n\n");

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
  const names = children.map((c, n) => `${n ? (/^[a-z]/i.test(c.name) ? " و " : " و") : ""}${isolate(c.name)}`).join("");
  const who = one ? `${one.gender === "f" ? "الطالبة" : "الطالب"} ${names}` : names;
  const child = !one ? "أولادكم" : one.gender === "f" ? "بنتكم" : "ابنكم";
  return layout([
    ["السلام عليكم ورحمة الله وبركاته،", `أهلاً بحضرتك ولي أمر ${who}.`],
    [`نوّرتونا في ${platform}.`, `حساب حضرتك جاهز لمتابعة ${child} معانا أول بأول.`],
    RULE,
    [`*كود ولي الأمر:* ${isolate(formatCode(input.parentCode))}`],
    one ? [`*${one.gender === "f" ? "كود الطالبة" : "كود الطالب"}:* ${isolate(formatCode(one.code))}`] : ["*أكواد الطلبة:*", ...children.map((c) => `\u200f• ${isolate(c.name)}: ${isolate(formatCode(c.code))}`)],
    RULE,
    ["*طريقة دخول حضرتك*", "1. افتح اللينك:", input.loginUrl],
    ["2. اكتب كود ولي الأمر.", "3. اكتب آخر 4 أرقام من رقم الموبايل اللي وصلتك عليه الرسالة دي."],
    [`${child} ${one?.gender === "f" ? "تدخل" : one ? "يدخل" : "يدخلوا"} من نفس اللينك باختيار «طالب»، وبالكود الخاص ${one ? (one.gender === "f" ? "بيها" : "بيه") : "بكل واحد"}.`],
    RULE,
    ["*حضرتك هتقدر تتابع*", "• الحضور والغياب، وميعاد الحصة الجاية", "• درجات الكويزات والواجبات والامتحانات", "• أيام التمرين كل أسبوع", "• ملاحظات المدرّس، وتقدر ترد عليها"],
    RULE,
    ["الأكواد خاصة بأسرتكم، فبرجاء عدم مشاركتها مع أي حد.", "لو احتجت أي مساعدة، رد على الرسالة دي وإحنا مع حضرتك."],
    ["مع خالص التحية،", `فريق ${platform}`],
  ]);
}

/** Carries the link to the weekly report. The report itself is not repeated here, so the parent always reads the latest wording. */
export function reportMessage(input: { studentName: string; gender: "m" | "f" | null; platformName: string; url: string }): string {
  const f = input.gender === "f";
  return layout([
    ["السلام عليكم،", `ده ملخص أسبوع ${isolate(input.studentName)} في البرمجة والذكاء الاصطناعي.`],
    ["*في التقرير*", `• ${f ? "حضورها ودرجاتها" : "حضوره ودرجاته"}`, "• حاجة واحدة نركّز عليها الأسبوع الجاي"],
    ["*افتح التقرير*", input.url],
    ["بيفتح على طول من غير كود، وشغال 14 يوم. وتقدر ترد علينا من نفس الصفحة."],
    input.platformName ? [`فريق ${isolate(input.platformName)}`] : [],
  ]);
}

/** The Arabic feedback message to a parent. Empty parts are left out. The teacher presses send. */
export function feedbackMessage(input: { studentName: string; strength: string | null; improve: string | null; homeAction: string | null; url: string }): string {
  const part = (title: string, body: string | null) => (body?.trim() ? [`*${title}*`, body.trim()] : []);
  return layout([
    ["السلام عليكم،", `دي متابعة ${isolate(input.studentName)} في البرمجة والذكاء الاصطناعي.`],
    part("نقطة قوة", input.strength),
    part("محتاج يتحسّن", input.improve),
    part("المطلوب في البيت", input.homeAction),
    ["*المتابعة كاملة على المنصة*", input.url],
  ]);
}
