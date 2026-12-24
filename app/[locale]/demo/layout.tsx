import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AccountControls } from "@/components/app/controls";
import { Shell } from "@/components/v2/shell";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: "titles" });
  return { title: t("demo"), robots: { index: false, follow: false } };
}

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return <Shell controls={<AccountControls theme="system" signedIn={false} />}>{children}</Shell>;
}
