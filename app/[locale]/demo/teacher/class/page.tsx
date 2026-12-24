import { setRequestLocale } from "next-intl/server";
import { ClassMode } from "@/components/app/class/class-mode";
import { getDemoClass } from "../../people";

export const dynamic = "force-dynamic"; // the sample class is always today

export default async function DemoClass({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ClassMode data={getDemoClass(locale)} />;
}
