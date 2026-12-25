import type { ClassData } from "@/components/app/class/types";
import type { ChildData } from "@/components/app/parent-home";
import type { FeedbackItem } from "@/components/app/feedback-card";
import type { DashboardData } from "@/components/app/teacher-dashboard";
import type { AttendanceStatus, StudentQuizRow } from "@/lib/db/types";
import { attendanceRate, attentionReasons, urgency } from "@/lib/follow-up";

/** Invented people for the prototype. Nothing here is a real student, and nothing is read from the database. */
const DAY = 24 * 3600_000;
const signal = (s: string): AttendanceStatus[] => [...s].map((c) => (c === "P" ? "present" : c === "L" ? "late" : "absent"));

const PEOPLE = [
  { id: "yousef", ar: "يوسف (وهمي)", en: "Youssef (sample)", group: 0, marks: signal("PPLPPAAA"), lastFeedback: 12 },
  { id: "malak", ar: "ملك (وهمي)", en: "Malak (sample)", group: 1, marks: signal("PAPLAPAP"), lastFeedback: 8 },
  { id: "omar", ar: "عمر (وهمي)", en: "Omar (sample)", group: 0, marks: signal("PPPPLPPP"), lastFeedback: 34 },
  { id: "salma", ar: "سلمى (وهمي)", en: "Salma (sample)", group: 1, marks: signal("PPPPPPPP"), lastFeedback: 5 },
];
const GROUPS = { ar: ["تانية ثانوي، السبت", "أولى ثانوي، أونلاين"], en: ["Grade 11, Saturday", "Grade 10, online"] };

const NOTES = {
  ar: [
    { strength: "شرح لزمايله فكرة المفتاح العام والمفتاح الخاص من غير مساعدة.", improve: "بيتلخبط بين التشفير والـ hashing وقت الحل.", home_action: "10 دقايق النهارده: يشرح لحضرتك الفرق بين التشفير والـ hashing بمثال من عنده." },
    { strength: "تسليم الواجب في ميعاده أسبوعين ورا بعض.", improve: "مشاركة أكتر في الحصة.", home_action: "سؤال واحد يجهّزه قبل كل حصة." },
  ],
  en: [
    { strength: "Explained public and private keys to classmates without help.", improve: "Mixes up encryption and hashing when solving.", home_action: "10 minutes today: ask them to explain the difference between encryption and hashing with their own example." },
    { strength: "Handed in homework on time two weeks in a row.", improve: "Take part more in class.", home_action: "Prepare one question before every class." },
  ],
};
const REPLY = { ar: "شكراً يا بشمهندس، هنذاكرها النهارده.", en: "Thank you, we'll go over it today." };

const CLASSMATES = {
  ar: ["يوسف", "عمر", "مريم", "كريم", "نور", "حبيبة", "زياد", "جنى", "مازن", "سيف", "ليلى", "آدم", "فريدة", "حمزة", "تاليا"],
  en: ["Youssef", "Omar", "Mariam", "Karim", "Nour", "Habiba", "Ziad", "Jana", "Mazen", "Seif", "Laila", "Adam", "Farida", "Hamza", "Talia"],
};

/** Fifteen invented students and one lesson, for the class-mode prototype. */
export function getDemoClass(locale: string): ClassData {
  const lang = locale === "ar" ? "ar" : "en";
  const starts = new Date();
  starts.setUTCHours(14, 0, 0, 0);
  const tr = (ar: string, en: string) => (lang === "ar" ? ar : en);
  return {
    id: "demo",
    group: GROUPS[lang][0]!,
    startsAt: starts.toISOString(),
    endsAt: new Date(starts.getTime() + 2 * 3600_000).toISOString(),
    timeZone: "Africa/Cairo",
    meetUrl: null,
    checkinUrl: "https://example.com/demo?checkin=",
    lessonId: "a",
    units: [{ id: "u", title: tr("وحدة تجريبية", "Sample unit"), lessons: [{ id: "a", title: tr("درس تجريبي أول", "First sample lesson") }, { id: "b", title: tr("درس تجريبي تاني", "Second sample lesson") }] }],
    materials: [
      { id: "m1", title: tr("ملخص الدرس (وهمي)", "Lesson summary (sample)"), kind: "note", lessonId: "a", body: tr("نص تجريبي بيظهر من غير ما تسيب الحصة.", "Sample text that opens without leaving the class.") },
      { id: "m2", title: tr("كلمات الدرس (وهمي)", "Key terms (sample)"), kind: "note", lessonId: "a", body: tr("نص تجريبي.", "Sample text.") },
    ],
    students: CLASSMATES[lang].map((name, i) => ({ id: String(i), name: `${name} ${tr("(وهمي)", "(sample)")}`, status: null, method: null, noted: false, ...(i === 3 ? { excused: tr("امتحان في المدرسة (مثال)", "School exam (sample)") } : {}) })),
  };
}

export function getDemoPeople(locale: string) {
  const lang = locale === "ar" ? "ar" : "en";
  const now = new Date();
  const ago = (days: number) => new Date(now.getTime() - days * DAY);
  // Class times as UTC hours: 14 is the late afternoon in Cairo.
  const at = (daysAhead: number, utcHour: number) => {
    const d = new Date(now.getTime() + daysAhead * DAY);
    d.setUTCHours(utcHour, 0, 0, 0);
    return d.toISOString();
  };

  const people = PEOPLE.map((p) => ({ ...p, name: p[lang], groupName: GROUPS[lang][p.group]!, reasons: attentionReasons({ marks: p.marks, lastFeedbackAt: ago(p.lastFeedback), now }) }));

  const feedback: FeedbackItem[] = NOTES[lang].map((n, i) => ({
    id: `note-${i}`,
    createdAt: ago(i === 0 ? 1 : 12).toISOString(),
    audience: i === 0 ? "parent" : "family",
    ...n,
    understanding: i === 0 ? 3 : 2,
    participation: i === 0 ? 4 : 2,
    homework: i === 0 ? 2 : 4,
    receipts: i === 0 ? [] : [{ seenAt: ago(11).toISOString(), reply: REPLY[lang] }],
    whatsapp: [],
  }));

  const dashboard: DashboardData = {
    attention: people.filter((p) => p.reasons.length > 0).sort((a, b) => urgency(b.reasons) - urgency(a.reasons)).map((p) => ({ id: p.id, name: p.name, group: p.groupName, marks: p.marks, reasons: p.reasons })),
    sessions: [
      { id: "a", group: GROUPS[lang][0]!, startsAt: at(0, 14), timeZone: "Africa/Cairo", present: 6, total: 8 },
      { id: "b", group: GROUPS[lang][1]!, startsAt: at(0, 17), timeZone: "Africa/Cairo", present: 0, total: 7 },
    ],
    groups: GROUPS[lang].map((name, i) => ({ id: String(i), name, rate: attendanceRate(people.filter((p) => p.group === i).flatMap((p) => p.marks)) })),
    replies: [{ id: "r", studentId: "yousef", student: people[0]!.name, text: REPLY[lang], at: ago(11).toISOString() }],
    todo: [],
  };

  const first = people[0]!;
  const profile = { id: first.id, name: first.name, subtitle: first.groupName, marks: first.marks, reasons: first.reasons, parentLinks: [], feedback };
  const quiz = (id: string, title: string, more: Partial<StudentQuizRow>): StudentQuizRow => ({
    id, title, kind: "quiz", opens_at: at(-3, 14), closes_at: null, duration_minutes: 20, questions: 10, state: "released", deadline_at: null, submitted_at: at(-2, 15), score: 8, max_score: 10, ...more,
  });
  const practice = {
    quizzes: lang === "ar"
      ? [quiz("q1", "كويز التشفير (وهمي)", {}), quiz("q2", "واجب كلمات السر (وهمي)", { kind: "homework", state: "open", closes_at: at(2, 18), score: null })]
      : [quiz("q1", "Encryption quiz (sample)", {}), quiz("q2", "Passwords homework (sample)", { kind: "homework", state: "open", closes_at: at(2, 18), score: null })],
    week: [6, 0, 10, 4, 0, 12, 7].map((answered, i) => ({ day: ago(6 - i).toISOString().slice(0, 10), answered })),
  };
  const child: ChildData = { practice, absence: { timeZone: "Africa/Cairo", upcoming: [at(1, 14), at(4, 14), at(8, 14)], notices: [] }, id: first.id, name: first.name, group: first.groupName, marks: first.marks, next: { startsAt: at(1, 14), timeZone: "Africa/Cairo" }, feedback };
  return { dashboard, profile, child };
}
