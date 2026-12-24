import { setRequestLocale } from "next-intl/server";
import { LessonPlayer } from "@/components/v2/lesson";
import { getDemoCurriculum } from "../data";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { lesson } = getDemoCurriculum(locale);
  return <LessonPlayer lesson={lesson} />;
}
