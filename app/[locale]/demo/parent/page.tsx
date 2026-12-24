import { setRequestLocale } from "next-intl/server";
import { ParentHome } from "@/components/app/parent-home";
import { getDemoPeople } from "../people";

export const dynamic = "force-dynamic"; // sample dates are relative to today

export default async function DemoParent({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ParentHome kids={[getDemoPeople(locale).child]} contactHref={null} />;
}
