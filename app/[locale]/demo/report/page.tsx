import { setRequestLocale } from "next-intl/server";
import { WeeklyReport } from "@/components/app/weekly-report";
import { addDays, draftReport, weekDays, weekStart, type ReportFacts } from "@/lib/weekly-report";
import { getDemoPeople } from "../people";

export const dynamic = "force-dynamic"; // the sample week is always the last one

/** The weekly report as a parent sees it, with invented numbers and the real drafting rules. */
export default async function DemoReport({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { child } = getDemoPeople(locale);
  const week = addDays(weekStart(new Date()), -7);
  const quiz = child.practice!.quizzes[0]!;
  const facts: ReportFacts = {
    marks: ["present", "late"], recent: ["present", "present", "late", "present", "absent", "present", "present", "late"],
    week: weekDays(week).map((day, i) => ({ day, answered: [6, 0, 10, 4, 0, 12, 7][i]! })),
    results: [{ title: quiz.title, score: 8, max: 10 }], missed: [],
  };
  // Real drafts are Arabic, because parents read them; the English prototype shows the sample note instead.
  const note = child.feedback[0]!;
  const draft = draftReport(facts, "m");
  const text = locale === "ar" ? draft : { strength: note.strength, improve: note.improve, homeAction: note.home_action };
  return <WeeklyReport id="demo" report={{ student: child.name, gender: "m", week, facts, ...text, seen: false, reply: null }} />;
}
