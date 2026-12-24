import { setRequestLocale } from "next-intl/server";
import { Today } from "@/components/v2/today";
import { getDemoCurriculum } from "./data";

export default async function DemoToday({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { lesson } = getDemoCurriculum(locale);
  return <Today lesson={lesson} />;
}
