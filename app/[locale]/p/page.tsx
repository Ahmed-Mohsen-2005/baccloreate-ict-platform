import { getTranslations, setRequestLocale } from "next-intl/server";
import { AnnouncementFeed } from "@/components/announcement-feed";
import { ActionForm } from "@/components/app/action-form";
import { ParentHome, type ChildData } from "@/components/app/parent-home";
import { Button } from "@/components/ui";
import { requireRole } from "@/lib/auth/viewer";
import { getSiteSettings } from "@/lib/curriculum";
import { parseSchedule } from "@/lib/db/domain";
import { loadFeedback, loadMarks, toFeedbackItem } from "@/lib/follow-up-data";
import { loadQuizzes, loadWeeks } from "@/lib/practice-data";
import { nextSession, upcomingSessions } from "@/lib/schedule";
import { createClient } from "@/lib/supabase/server";
import { acknowledgeFeedback, confirmConsent, notifyAbsence, withdrawAbsence } from "./actions";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("parent");

export default async function ParentPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewer = await requireRole("parent", locale);
  const t = await getTranslations("parent");
  const supabase = await createClient();
  const now = new Date();

  const [children, { data: consents }, settings, marks] = await Promise.all([
    supabase.from("students").select("id, display_name, group_id").order("display_name"),
    supabase.from("consents").select("student_id, parent_id").eq("method", "parent_portal").is("withdrawn_at", null),
    getSiteSettings(),
    loadMarks(supabase, now),
  ]);
  if (children.error) throw new Error(`Could not load children: ${children.error.message}`);
  const groupIds = children.data.map((c) => c.group_id).filter((g): g is string => Boolean(g));
  const [{ data: groups }, notes, weeks, quizzes, { data: notices }] = await Promise.all([
    groupIds.length
      ? supabase.from("groups").select("id, name, schedule, timezone").in("id", groupIds)
      : Promise.resolve({ data: [] as { id: string; name: string; schedule: unknown; timezone: string }[] }),
    loadFeedback(supabase, children.data.map((c) => c.id)),
    loadWeeks(supabase, children.data.map((c) => c.id), now),
    Promise.all(children.data.map(async (c) => [c.id, await loadQuizzes(supabase, c.id)] as const)).then((rows) => new Map(rows)),
    supabase.from("absence_notices").select("student_id, starts_at, reason").gt("starts_at", now.toISOString()).order("starts_at"),
  ]);
  const confirmed = new Set((consents ?? []).filter((c) => c.parent_id === viewer.subjectId).map((c) => c.student_id));

  const kids: ChildData[] = children.data.map((child) => {
    const group = (groups ?? []).find((g) => g.id === child.group_id);
    const next = group ? nextSession(parseSchedule(group.schedule), now, group.timezone) : null;
    return {
      id: child.id,
      name: child.display_name,
      group: group?.name ?? null,
      marks: marks.get(child.id) ?? [],
      next: next && group ? { startsAt: next.startsAt.toISOString(), timeZone: group.timezone } : null,
      feedback: notes.filter((n) => n.row.student_id === child.id).map((n) => toFeedbackItem(n)),
      absence: group ? {
        timeZone: group.timezone,
        upcoming: upcomingSessions(parseSchedule(group.schedule), now, 4, group.timezone).map((d) => d.toISOString()),
        notices: (notices ?? []).filter((n) => n.student_id === child.id).map((n) => ({ startsAt: new Date(n.starts_at).toISOString(), reason: n.reason })),
      } : undefined,
      practice: { quizzes: quizzes.get(child.id) ?? [], week: weeks.get(child.id) ?? [] },
      consent: confirmed.has(child.id) ? undefined : (
        <ActionForm action={confirmConsent} done={t("consentDone")} className="rounded-3xl border-2 border-accent p-5">
          <p className="text-xl font-extrabold">{t("consentTitle")}</p>
          <p className="mb-4 mt-1 text-base">{t("consentBody", { name: child.display_name })}</p>
          <input type="hidden" name="student_id" value={child.id} />
          <Button type="submit" className="w-full">{t("consentAgree")}</Button>
        </ActionForm>
      ),
    };
  });

  return (
    <ParentHome kids={kids} acknowledge={acknowledgeFeedback} absenceActions={{ notify: notifyAbsence, withdraw: withdrawAbsence }} contactHref={settings?.whatsapp_e164 ? `https://wa.me/${settings.whatsapp_e164.replace(/\D/g, "")}` : null}>
      <AnnouncementFeed />
    </ParentHome>
  );
}
