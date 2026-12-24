import { setRequestLocale } from "next-intl/server";
import { TeacherDashboard } from "@/components/app/teacher-dashboard";
import { getDemoPeople } from "../people";

export const dynamic = "force-dynamic"; // sample dates are relative to today

export default async function DemoTeacher({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <TeacherDashboard data={getDemoPeople(locale).dashboard} studentHref="/demo/teacher/student" sessionHref="/demo/teacher/student" />;
}
