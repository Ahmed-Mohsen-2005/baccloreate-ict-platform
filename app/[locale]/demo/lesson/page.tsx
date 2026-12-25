import { setRequestLocale } from "next-intl/server";
import { DemoPlayer } from "@/components/lessons/demo-player";
import { findLesson } from "@/content/lessons";
import { startStep } from "@/lib/lessons-data";

/** The public sample is lesson 2-1 only. Unapproved lessons open here on the developer's own computer, never on the live site. */
export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ step?: string; code?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { step, code } = await searchParams;
  const lesson = (process.env.NODE_ENV === "production" ? null : findLesson("g11", code)) ?? findLesson("g11", "2-1")!;
  return <div className="domain-cipher"><DemoPlayer key={lesson.code} lesson={lesson} edition={locale === "ar" ? "ar" : "en"} start={startStep(step)} /></div>; // the samples are all from the cybersecurity unit
}
