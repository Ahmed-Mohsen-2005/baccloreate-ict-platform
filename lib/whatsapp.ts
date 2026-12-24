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

/**
 * The Arabic "your codes" message to a parent: every child's code plus the parent's own code.
 * Copy lives here (not in messages/*.json) because it leaves the app as a WhatsApp text.
 */
export function codesMessage(input: {
  platformName: string;
  children: CodeMessageChild[];
  parentCode: string;
  loginUrl: string;
}): string {
  const names = input.children.map((c) => c.name).join(" و");
  const lines = [
    `أهلاً يا ولي أمر ${names}،`,
    input.platformName
      ? `دي أكواد الدخول على ${input.platformName}.`
      : "دي أكواد الدخول على منصة البرمجة والذكاء الاصطناعي.",
    "",
    ...input.children.map((c) => `كود ${c.gender === "f" ? "الطالبة" : "الطالب"} ${c.name}: ${formatCode(c.code)}`),
    `كود حضرتك كولي أمر: ${formatCode(input.parentCode)}`,
    "وانت داخل بكود ولي الأمر هتكتب كمان آخر ٤ أرقام من رقم موبايلك.",
    "",
    `ادخلوا من هنا: ${input.loginUrl}`,
    "الأكواد دي خاصة، متبعتوهاش لحد.",
  ];
  return lines.join("\n");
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
