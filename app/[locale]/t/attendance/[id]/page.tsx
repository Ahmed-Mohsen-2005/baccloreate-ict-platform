import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { z } from "zod";
import { ClassMode } from "@/components/app/class/class-mode";
import { siteUrl } from "@/lib/site-url";
import { getCurriculum, localTitle } from "@/lib/curriculum";
import { ltrCode } from "@/lib/digits";
import { createClient } from "@/lib/supabase/server";
import { saveFeedback } from "../../feedback/actions";
import { clearAttendance, markAllPresent, markAttendance, rotateCheckinCode, sessionMarks, setSessionLesson, stopCheckin } from "../actions";
import { closeLive, liveBank, liveState, startLive } from "../live-actions";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("teacher.class");

export default async function ClassPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  if (!z.uuid().safeParse(id).success) notFound();
  const supabase = await createClient();

  const { data: session } = await supabase.from("class_sessions").select("id, group_id, starts_at, ends_at, lesson_id").eq("id", id).maybeSingle();
  if (!session) notFound();
  const { data: group } = await supabase.from("groups").select("name, venue, meet_url, timezone, grade_level_id, edition").eq("id", session.group_id).single();
  if (!group) notFound();

  const [students, marks, curriculum, materials, restrictions] = await Promise.all([
    supabase.from("students").select("id, display_name").eq("group_id", session.group_id).eq("status", "active").is("deleted_at", null).order("display_name"),
    supabase.from("attendance").select("student_id, status, method").eq("session_id", id),
    getCurriculum(),
    supabase.from("materials").select("id, title, kind, lesson_id, body, edition").eq("grade_level_id", group.grade_level_id).not("lesson_id", "is", null).order("created_at"),
    supabase.from("material_groups").select("material_id, group_id"),
  ]);
  // An empty list would look like "nobody is marked yet", and marking again would hide the real problem.
  const failure = students.error ?? marks.error;
  if (failure) throw new Error(`Could not load the class: ${failure.message}`);
  const roster = students.data ?? [];
  const [{ data: notes }, { data: notices }] = await Promise.all([
    supabase.from("feedback").select("student_id").in("student_id", roster.map((s) => s.id)).gte("created_at", session.starts_at),
    supabase.from("absence_notices").select("student_id, reason").eq("starts_at", session.starts_at),
  ]);
  const excused = new Map((notices ?? []).map((n) => [n.student_id, n.reason]));

  const noted = new Set((notes ?? []).map((n) => n.student_id));
  const markBy = new Map((marks.data ?? []).map((m) => [m.student_id, m]));
  const titleLocale = group.edition;
  const allowed = new Map<string, string[]>();
  for (const r of restrictions.data ?? []) allowed.set(r.material_id, [...(allowed.get(r.material_id) ?? []), r.group_id]);

  return (
    <ClassMode
      actions={{ mark: markAttendance, markAllPresent, clear: clearAttendance, marks: sessionMarks, setLesson: setSessionLesson, rotateCode: rotateCheckinCode, stopCode: stopCheckin, note: saveFeedback, live: { state: liveState, start: startLive, close: closeLive, bank: liveBank } }}
      data={{
        id: session.id,
        group: group.name,
        startsAt: session.starts_at,
        endsAt: session.ends_at,
        timeZone: group.timezone,
        meetUrl: group.venue === "online" ? group.meet_url : null,
        checkinUrl: `${siteUrl()}${locale === "ar" ? "/ar" : ""}/login?as=student&checkin=`,
        lessonId: session.lesson_id,
        units: (curriculum.find((g) => g.id === group.grade_level_id)?.units ?? []).map((u) => ({
          id: u.id,
          title: `${u.code}. ${localTitle(u, titleLocale).text}`,
          lessons: u.lessons.map((l) => ({ id: l.id, title: `${ltrCode(l.code)} ${localTitle(l, titleLocale).text}` })),
        })),
        materials: (materials.data ?? []).flatMap((m) =>
          m.lesson_id && (!m.edition || m.edition === group.edition) && (!allowed.has(m.id) || allowed.get(m.id)!.includes(session.group_id))
            ? [{ id: m.id, title: m.title, kind: m.kind, lessonId: m.lesson_id, body: m.body }]
            : [],
        ),
        students: roster.map((s) => ({ id: s.id, name: s.display_name, status: markBy.get(s.id)?.status ?? null, method: markBy.get(s.id)?.method ?? null, noted: noted.has(s.id), excused: excused.get(s.id) })),
      }}
    />
  );
}
