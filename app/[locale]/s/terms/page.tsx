import { getTranslations, setRequestLocale } from "next-intl/server";
import { z } from "zod";
import { Flashcards } from "@/components/practice/flashcards";
import { Link } from "@/i18n/navigation";
import { requireRole } from "@/lib/auth/viewer";
import { pageTitle } from "@/lib/page-title";
import { cairoDay } from "@/lib/practice-data";
import { createClient } from "@/lib/supabase/server";
import { rateTerm } from "../practice/actions";

export const generateMetadata = pageTitle("student.terms");
const SET = 20;

export default async function TermsPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ lesson?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewer = await requireRole("student", locale);
  const lesson = z.uuid().safeParse((await searchParams).lesson);
  const t = await getTranslations("practice.cards");
  const supabase = await createClient();
  let query = supabase.from("terms").select("*").order("term_en").limit(1000);
  if (lesson.success) query = query.eq("lesson_id", lesson.data);
  const [{ data: terms, error }, { data: seen }] = await Promise.all([query, supabase.from("term_cards").select("term_id, due_on").eq("student_id", viewer.subjectId ?? "").limit(1000)]);
  if (error) throw new Error(`Could not load terms: ${error.message}`);
  const due = new Map((seen ?? []).map((c) => [c.term_id, c.due_on]));
  const today = cairoDay(new Date());
  // Due first, then never seen, then the rest, so opening the page early still gives something to revise.
  const rank = (id: string) => (!due.has(id) ? 1 : due.get(id)! <= today ? 0 : 2);
  const cards = terms.sort((a, b) => rank(a.id) - rank(b.id)).slice(0, SET).map((x) => ({ id: x.id, en: x.term_en, ar: x.term_ar, defEn: x.definition_en, defAr: x.definition_ar }));
  if (cards.length === 0)
    return <div className="mx-auto flex max-w-xl flex-col items-start gap-4 pt-6"><h1 className="text-3xl font-extrabold">{t("emptyTitle")}</h1><p className="text-lg">{t("emptyBody")}</p><Link href="/s/practice" className="v2-cta">{t("back")}</Link></div>;
  return <Flashcards cards={cards} rate={rateTerm} backHref={lesson.success ? `/s/lessons/${lesson.data}` : "/s/practice"} />;
}
