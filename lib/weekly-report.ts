import type { AttendanceStatus, Gender } from "@/lib/db/types";
import { localClock } from "@/lib/schedule";

const DAY = 24 * 3600_000;
const TZ = "Africa/Cairo";

/** A snapshot of numbers from the register, the quizzes and the practice log. Nothing here is written by hand. */
export type ReportFacts = {
  /** This week's classes, oldest first. */
  marks: AttendanceStatus[];
  /** The last eight classes, for the signal. */
  recent: AttendanceStatus[];
  week: { day: string; answered: number }[];
  results: { title: string; score: number; max: number }[];
  missed: string[];
};
export type ReportText = { strength: string; improve: string; homeAction: string };

const isoDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, dateStyle: "short" }).format(d);
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);

/** The Saturday that starts the Cairo week containing `date`. */
export function weekStart(date: Date): string {
  return addDays(isoDay(date), -((localClock(date, TZ).weekday + 1) % 7));
}
/** On Saturday and Sunday the week worth reporting is the one that just ended. */
export function reportWeek(now: Date): string {
  const start = weekStart(now);
  const weekday = localClock(now, TZ).weekday;
  return weekday === 6 || weekday === 0 ? addDays(start, -7) : start;
}
export const weekDays = (start: string) => [0, 1, 2, 3, 4, 5, 6].map((n) => addDays(start, n));

export const isQuiet = (f: ReportFacts) => f.marks.length === 0 && f.results.length === 0 && f.missed.length === 0 && f.week.every((d) => d.answered === 0);

/** Rows saved by an older version, or by hand, must not break the page a parent opens. */
export function readFacts(value: unknown): ReportFacts {
  const f = (value && typeof value === "object" ? value : {}) as Partial<ReportFacts>;
  const list = <T,>(x: T[] | undefined) => (Array.isArray(x) ? x : []);
  return { marks: list(f.marks), recent: list(f.recent), week: list(f.week), results: list(f.results), missed: list(f.missed) };
}

/**
 * A first draft from plain rules, for the teacher to change. Empty where the numbers have nothing honest to say.
 * It is Arabic whatever language the teacher uses, because parents read it (like the WhatsApp messages).
 */
export function draftReport(f: ReportFacts, gender: Gender | null): ReportText {
  const g = (m: string, w: string) => (gender === "f" ? w : m);
  const absent = f.marks.filter((m) => m === "absent").length;
  const late = f.marks.filter((m) => m === "late").length;
  const days = f.week.filter((d) => d.answered > 0).length;
  const share = (r: { score: number; max: number }) => (r.max > 0 ? r.score / r.max : 0);
  const best = [...f.results].sort((a, b) => share(b) - share(a))[0];
  const worst = [...f.results].sort((a, b) => share(a) - share(b))[0];

  let strength = "";
  if (best && share(best) >= 0.8) strength = `${g("جاب", "جابت")} ${best.score} من ${best.max} في «${best.title}»، ودي نتيجة قوية.`;
  else if (days >= 3) strength = `${g("اتمرن", "اتمرنت")} على المنصة ${days} أيام الأسبوع ده، والانتظام ده بيفرق.`;
  else if (f.marks.length > 0 && absent === 0) strength = late === 0 ? `${g("حضر", "حضرت")} كل حصص الأسبوع في ميعادها.` : `${g("حضر", "حضرت")} كل حصص الأسبوع.`;

  if (absent > 0) return {
    strength,
    improve: `${absent === 1 ? "فاتت حصة" : absent === 2 ? "فاتت حصتين" : `فاتت ${absent} حصص`} الأسبوع ده، وفيها شرح مهم للي بعده.`,
    homeAction: `${g("يفتح", "تفتح")} الدرس على المنصة ${g("ويسألنا", "وتسألنا")} في أي نقطة مش واضحة قبل الحصة الجاية.`,
  };
  if (f.missed[0]) return {
    strength,
    improve: `«${f.missed[0]}» ما اتسلّمش قبل ميعاده.`,
    homeAction: `${g("يراجع", "تراجع")} مواعيد التسليم في أول الأسبوع ${g("ويحط", "وتحط")} تنبيه على الموبايل.`,
  };
  if (worst && share(worst) < 0.6) return {
    strength,
    improve: `«${worst.title}» ${g("محتاج منه", "محتاج منها")} مراجعة: ${worst.score} من ${worst.max}.`,
    homeAction: "10 دقايق كل يوم في «كراسة أخطائي» على المنصة، لحد ما الأسئلة دي تخلص.",
  };
  if (late > 0) return { strength, improve: "الدخول في ميعاد الحصة، لأن أول 10 دقايق بيبقى فيها الفكرة الأساسية.", homeAction: `${g("يجهّز", "تجهّز")} الكتاب والموبايل قبل الحصة بربع ساعة.` };
  if (days === 0) return { strength, improve: "مفيش تمرين متسجل على المنصة الأسبوع ده.", homeAction: "10 دقايق تمرين على المنصة، 3 أيام في الأسبوع." };
  return { strength, improve: "", homeAction: `${g("يكمّل", "تكمّل")} على نفس النظام: 10 دقايق تمرين في اليوم.` };
}

/** A note the teacher wrote this week says it better than any rule, so its parts win. */
export function withNote(draft: ReportText, note: { strength: string | null; improve: string | null; home_action: string | null } | undefined): ReportText {
  if (!note) return draft;
  return { strength: note.strength?.trim() || draft.strength, improve: note.improve?.trim() || draft.improve, homeAction: note.home_action?.trim() || draft.homeAction };
}
