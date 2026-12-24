import { getTranslations, setRequestLocale } from "next-intl/server";
import { getDemoQuestions } from "../questions";
import { DemoQuiz } from "./client";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("v2");
  return <div className="domain-cipher"><DemoQuiz questions={getDemoQuestions(locale)} title={t("sampleQuiz")} /></div>;
}
