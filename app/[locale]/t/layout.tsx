import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppShell, type ShellItem } from "@/components/app/app-shell";
import { AccountControls } from "@/components/app/controls";
import { requireRole } from "@/lib/auth/viewer";
import { platformName } from "@/lib/brand";
import { getSiteSettings } from "@/lib/curriculum";

export default async function TeacherLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewer = await requireRole("teacher", locale);
  const t = await getTranslations("teacher.nav");
  const ta = await getTranslations("app.nav");
  const settings = await getSiteSettings();

  // The first four are the daily ones: they are the phone's bottom bar.
  const items: ShellItem[] = [
    { href: "/t", label: t("dashboard"), icon: "home" },
    { href: "/t/attendance", label: t("attendance"), icon: "attendance" },
    { href: "/t/students", label: t("students"), icon: "students" },
    { href: "/t/feedback", label: ta("feedback"), icon: "feedback" },
    { href: "/t/materials", label: t("materials"), icon: "materials" },
    { href: "/t/announcements", label: t("announcements"), icon: "announcements" },
    { href: "/t/groups", label: t("groups"), icon: "groups" },
    { href: "/t/codes", label: t("codes"), icon: "codes" },
    { href: "/t/join-requests", label: t("joinRequests"), icon: "join" },
    { href: "/t/curriculum", label: t("curriculum"), icon: "curriculum" },
    { href: "/t/settings", label: t("settings"), icon: "settings" },
  ];
  return (
    <AppShell brand={platformName(settings, locale, t("dashboard"))} items={items} controls={<AccountControls theme={viewer.theme} />}>
      {children}
    </AppShell>
  );
}
