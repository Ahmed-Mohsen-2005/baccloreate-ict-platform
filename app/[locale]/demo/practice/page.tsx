import { getTranslations, setRequestLocale } from "next-intl/server";
import { getDemoQuestions } from "../questions";
import { DemoPractice } from "./client";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("practice");
  return <div className="domain-brand"><DemoPractice questions={getDemoQuestions(locale)} title={t("title")} /></div>;
}
