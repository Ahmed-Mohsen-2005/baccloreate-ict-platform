import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppShell } from "@/components/app/app-shell";
import { AccountControls } from "@/components/app/controls";
import { requireRole } from "@/lib/auth/viewer";
import { platformName } from "@/lib/brand";
import { getSiteSettings } from "@/lib/curriculum";

export default async function StudentLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewer = await requireRole("student", locale);
  const [settings, t, ta] = await Promise.all([getSiteSettings(), getTranslations("landing"), getTranslations("app.nav")]);
  return (
    <AppShell
      brand={platformName(settings, locale, t("title"))}
      items={[
        { href: "/s", label: ta("home"), icon: "home" },
        { href: "/s/map", label: ta("map"), icon: "map" },
        { href: "/s/practice", label: ta("practice"), icon: "practice" },
        { href: "/s/quizzes", label: ta("quizzes"), icon: "quiz" },
        { href: "/s/checkin", label: ta("checkin"), icon: "checkin" },
      ]}
      controls={<AccountControls theme={viewer.theme} />}
    >
      {children}
    </AppShell>
  );
}
