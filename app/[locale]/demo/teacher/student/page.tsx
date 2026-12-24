import { setRequestLocale } from "next-intl/server";
import { StudentProfile } from "@/components/app/student-profile";
import { getDemoPeople } from "../../people";

export const dynamic = "force-dynamic"; // sample dates are relative to today

export default async function DemoStudentProfile({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <StudentProfile data={getDemoPeople(locale).profile} />;
}
