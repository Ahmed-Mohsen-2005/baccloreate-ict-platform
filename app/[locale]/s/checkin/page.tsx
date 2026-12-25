import { getTranslations, setRequestLocale } from "next-intl/server";
import { LiveCard } from "@/components/app/live-card";
import { PageTitle } from "@/components/ui";
import { requireRole } from "@/lib/auth/viewer";
import { answerLive, loadLive } from "./live-actions";
import { CheckinForm } from "./checkin-form";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("student.checkin");

/** Reached by typing the code, or by scanning the teacher's QR (which comes here through the sign-in page with ?code=). */
export default async function CheckinPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ code?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireRole("student", locale);
  const { code } = await searchParams;
  const t = await getTranslations("student.checkin");
  const tl = await getTranslations("live");
  const initial = /^[0-9]{4}$/.test(code ?? "") ? (code as string) : "";

  return (
    <>
      <PageTitle intro={t("intro")}>{t("title")}</PageTitle>
      <CheckinForm initialCode={initial} />
      <section aria-labelledby="live-title" className="mt-10 max-w-xl">
        <h2 id="live-title" className="text-xl font-extrabold">{tl("studentTitle")}</h2>
        <LiveCard actions={{ load: loadLive, answer: answerLive }} />
      </section>
    </>
  );
}
