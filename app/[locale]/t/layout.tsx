import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppShell, type ShellItem } from "@/components/app/app-shell";
import { AccountControls } from "@/components/app/controls";
import { Finder } from "@/components/app/finder";
import { requireRole } from "@/lib/auth/viewer";
import { platformName } from "@/lib/brand";
import { getSiteSettings } from "@/lib/curriculum";
import { loadFinder } from "./find-actions";

export default async function TeacherLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewer = await requireRole("teacher", locale);
  const t = await getTranslations("teacher.nav");
  const ta = await getTranslations("app.nav");
  const settings = await getSiteSettings();

  // Two halves: what happens every day, then what is set up now and then.
  // The first four are the phone's bottom bar.
  const items: ShellItem[] = [
    { href: "/t", label: t("dashboard"), icon: "home" },
    { href: "/t/attendance", label: t("attendance"), icon: "attendance" },
    { href: "/t/students", label: t("students"), icon: "students" },
    { href: "/t/quizzes", label: t("quizzes"), icon: "quiz" },
    { href: "/t/feedback", label: ta("feedback"), icon: "feedback" },
    { href: "/t/reports", label: t("reports"), icon: "report" },
    { href: "/t/inbox", label: t("inbox"), icon: "inbox" },
    { href: "/t/lessons", label: t("lessons"), icon: "lesson" },
    { href: "/t/questions", label: t("questions"), icon: "practice" },
    { href: "/t/grades", label: t("grades"), icon: "grades" },
    { href: "/t/materials", label: t("materials"), icon: "materials" },
    { href: "/t/announcements", label: t("announcements"), icon: "announcements" },
    ...([
      { href: "/t/groups", label: t("groups"), icon: "groups" },
      { href: "/t/join-requests", label: t("joinRequests"), icon: "join" },
      { href: "/t/codes", label: t("codes"), icon: "codes" },
      { href: "/t/curriculum", label: t("curriculum"), icon: "curriculum" },
      { href: "/t/settings", label: t("settings"), icon: "settings" },
    ] as const).map((i) => ({ ...i, section: t("setup") })),
  ];
  return (
    <AppShell brand={platformName(settings, locale, t("dashboard"))} items={items} finder={<Finder load={loadFinder} />} controls={<AccountControls theme={viewer.theme} />}>
      {children}
    </AppShell>
  );
}
