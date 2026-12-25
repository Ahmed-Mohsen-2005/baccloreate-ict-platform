import { getTranslations, setRequestLocale } from "next-intl/server";
import { TeacherDashboard } from "@/components/app/teacher-dashboard";
import { Notice, PageTitle, Sheet, buttonClass } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { hasPlatformName } from "@/lib/brand";
import { getSiteSettings } from "@/lib/curriculum";
import { attendanceRate, attentionReasons, urgency } from "@/lib/follow-up";
import { loadMarks } from "@/lib/follow-up-data";
import { createClient } from "@/lib/supabase/server";
import { loadTodaySessions } from "@/lib/today-sessions";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("teacher.home");

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("teacher.dashboard");
  const supabase = await createClient();

  const now = new Date();

  const [students, noGroup, pending, parents, codeMessages, settings, groups, notes, replies, waiting, reportReplies] = await Promise.all([
    supabase.from("students").select("id, display_name, group_id").eq("status", "active").is("deleted_at", null),
    supabase.from("students").select("id", { count: "exact", head: true }).is("deleted_at", null).is("group_id", null),
    supabase.from("join_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("parents").select("id").is("deleted_at", null),
    supabase.from("messages").select("recipient_parent_id").eq("template", "codes").neq("status", "draft"),
    getSiteSettings(),
    supabase.from("groups").select("id, name").is("archived_at", null).order("name"),
    supabase.from("feedback").select("id, student_id, audience, created_at").order("created_at", { ascending: false }).limit(1000),
    supabase.from("feedback_receipts").select("id, feedback_id, reply, updated_at").not("reply", "is", null).order("updated_at", { ascending: false }).limit(5),
    supabase.from("student_questions").select("id", { count: "exact", head: true }).is("answered_at", null),
    supabase.from("weekly_reports").select("id, student_id, reply, seen_at").not("reply", "is", null).order("seen_at", { ascending: false }).limit(5),
  ]);
  if (students.error) throw new Error(`Could not load students: ${students.error.message}`);

  const studentCount = students.data.length;
  const sentTo = new Set((codeMessages.data ?? []).map((m) => m.recipient_parent_id));
  const unsentFamilies = (parents.data ?? []).filter((p) => !sentTo.has(p.id)).length;

  const items = [
    { show: (waiting.count ?? 0) > 0, text: t("questionsWaiting", { count: waiting.count ?? 0 }), href: "/t/inbox" },
    { show: (noGroup.count ?? 0) > 0, text: t("noGroup", { count: noGroup.count ?? 0 }), href: "/t/students?filter=nogroup" },
    { show: (pending.count ?? 0) > 0, text: t("pendingRequests", { count: pending.count ?? 0 }), href: "/t/join-requests" },
    { show: unsentFamilies > 0, text: t("codesNotSent", { count: unsentFamilies }), href: "/t/codes" },
  ].filter((i) => i.show);

  const [marks, sessions] = studentCount > 0 ? await Promise.all([loadMarks(supabase, now), loadTodaySessions(supabase, now)]) : [new Map<string, never[]>(), []];
  const groupName = new Map((groups.data ?? []).map((g) => [g.id, g.name]));
  const studentById = new Map(students.data.map((s) => [s.id, s]));
  const noteById = new Map((notes.data ?? []).map((n) => [n.id, n]));
  // Notes come newest first, so the first one a parent could see is the latest.
  const lastSent = new Map<string, Date>();
  for (const n of notes.data ?? []) if (n.audience !== "private" && !lastSent.has(n.student_id)) lastSent.set(n.student_id, new Date(n.created_at));

  const data = {
    attention: students.data
      .map((s) => {
        const own = marks.get(s.id) ?? [];
        return { id: s.id, name: s.display_name, group: groupName.get(s.group_id ?? "") ?? null, marks: own, reasons: attentionReasons({ marks: own, lastFeedbackAt: lastSent.get(s.id) ?? null, now }) };
      })
      .filter((s) => s.reasons.length > 0)
      .sort((a, b) => urgency(b.reasons) - urgency(a.reasons))
      .slice(0, 8),
    sessions,
    groups: (groups.data ?? []).map((g) => ({
      id: g.id,
      name: g.name,
      rate: attendanceRate(students.data.filter((s) => s.group_id === g.id).flatMap((s) => marks.get(s.id) ?? [])),
    })),
    replies: [
      ...(replies.data ?? []).map((r) => ({ id: r.id, studentId: noteById.get(r.feedback_id)?.student_id ?? "", text: r.reply, at: r.updated_at })),
      ...(reportReplies.data ?? []).map((r) => ({ id: r.id, studentId: r.student_id, text: r.reply, at: r.seen_at ?? "" })),
    ].flatMap((r) => {
      const student = studentById.get(r.studentId);
      return student && r.text ? [{ ...r, text: r.text, student: student.display_name }] : [];
    }).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 5),
    todo: items,
  };

  return (
    <>
      {!hasPlatformName(settings) && (
        <div className="mb-4">
          <Notice>
            {t("setupSettings")}{" "}
            <Link href="/t/settings" className="font-semibold underline underline-offset-4">
              {t("setupSettingsCta")}
            </Link>
          </Notice>
        </div>
      )}

      {studentCount === 0 ? (
        <Sheet className="max-w-prose">
          <PageTitle>{t("emptyTitle")}</PageTitle>
          <p className="mt-2 text-pencil">{t("emptyBody")}</p>
          <Link href="/t/students/import" className={buttonClass("primary", "mt-4")}>
            {t("importCta")}
          </Link>
        </Sheet>
      ) : (
        <TeacherDashboard studentHref="/t/students/" sessionHref="/t/attendance/" data={data} />
      )}
    </>
  );
}
