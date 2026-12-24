import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppShell } from "@/components/app/app-shell";
import { AccountControls } from "@/components/app/controls";
import { requireRole } from "@/lib/auth/viewer";
import { platformName } from "@/lib/brand";
import { getSiteSettings } from "@/lib/curriculum";

export default async function ParentLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewer = await requireRole("parent", locale);
  const [settings, t, ta] = await Promise.all([getSiteSettings(), getTranslations("landing"), getTranslations("app.nav")]);
  return (
    <AppShell brand={platformName(settings, locale, t("title"))} items={[{ href: "/p", label: ta("home"), icon: "home" }]} controls={<AccountControls theme={viewer.theme} />}>
      {children}
    </AppShell>
  );
}
