import { getTranslations, setRequestLocale } from "next-intl/server";
import { AnnouncementFeed } from "@/components/announcement-feed";
import { StudentHome } from "@/components/app/student-home";
import { requireRole } from "@/lib/auth/viewer";
import { getCurriculum, localTitle } from "@/lib/curriculum";
import { parseSchedule } from "@/lib/db/domain";
import { loadFeedback, loadMarks, toFeedbackItem } from "@/lib/follow-up-data";
import { studentTask } from "@/lib/student-task";
import { publishedLesson } from "@/lib/lessons-data";
import { countDue, loadProgress, loadQuizzes } from "@/lib/practice-data";
import { canJoinNow, nextSession } from "@/lib/schedule";
import { createClient } from "@/lib/supabase/server";
import { latestLessonId } from "./latest-lesson";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("student.home");

export default async function StudentPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewer = await requireRole("student", locale);
  const t = await getTranslations("student");
  const supabase = await createClient();
  const now = new Date();

  const { data: student } = await supabase.from("students").select("*").eq("id", viewer.subjectId ?? "").maybeSingle();
  if (!student) return <p>{t("noGroupYet")}</p>;

  // A class is "live" from 30 minutes before it starts to 30 minutes after it ends (matches check_in()).
  const half = 30 * 60_000;
  const [{ data: group }, curriculum, marks, notes, { data: live }, lessonId, quizzes, due, progress, answers] = await Promise.all([
    student.group_id ? supabase.from("groups").select("*").eq("id", student.group_id).maybeSingle() : Promise.resolve({ data: null }),
    getCurriculum(),
    loadMarks(supabase, now, student.id),
    loadFeedback(supabase, [student.id], 1),
    student.group_id
      ? supabase
          .from("class_sessions")
          .select("id")
          .eq("group_id", student.group_id)
          .lte("starts_at", new Date(now.getTime() + half).toISOString())
          .gte("ends_at", new Date(now.getTime() - half).toISOString())
          .limit(1)
      : Promise.resolve({ data: [] as { id: string }[] }),
    latestLessonId(supabase, student.group_id, now),
    loadQuizzes(supabase, student.id),
    countDue(supabase, now),
    loadProgress(supabase, student.id),
    supabase.from("student_questions").select("id", { count: "exact", head: true }).not("answered_at", "is", null).is("seen_at", null),
  ]);
  const next = group ? nextSession(parseSchedule(group.schedule), now, group.timezone) : null;
  const unit = curriculum.flatMap((g) => g.units).find((u) => u.lessons.some((l) => l.id === lessonId));
  const lesson = unit?.lessons.find((l) => l.id === lessonId);
  const gradeCode = curriculum.find((g) => g.id === student.grade_level_id)?.code;
  const interactive = lesson && gradeCode ? await publishedLesson(supabase, gradeCode, lesson) : null;
  const titleLocale = student.edition === "ar" ? "ar" : "en"; // titles follow the student's book edition

  return (
    <StudentHome
      data={{
        greeting: t("hello", { name: student.display_name.split(" ")[0] ?? student.display_name }),
        group: group ? t("yourGroup", { group: group.name }) : t("noGroupYet"),
        marks: marks.get(student.id) ?? [],
        next: next && group ? { startsAt: next.startsAt.toISOString(), timeZone: group.timezone, joinUrl: group.venue === "online" && canJoinNow(next) ? group.meet_url : null } : null,
        checkinOpen: (live ?? []).length > 0,
        lesson: unit && lesson ? { id: lesson.id, code: lesson.code, title: localTitle(lesson, titleLocale).text, domain: lesson.domain ?? unit.domain } : null,
        task: studentTask({ quizzes, due, play: lesson && interactive && !interactive.run ? { id: lesson.id, minutes: interactive.content.minutes } : null, lesson: lesson && progress.has(lesson.id) ? { id: lesson.id, left: progress.get(lesson.id)!.total - progress.get(lesson.id)!.known } : null, now }),
        answers: answers.count ?? 0,
        feedback: notes[0] ? toFeedbackItem(notes[0]) : null,
      }}
    >
      <AnnouncementFeed />
    </StudentHome>
  );
}
