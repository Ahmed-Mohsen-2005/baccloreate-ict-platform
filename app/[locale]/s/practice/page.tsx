import { getTranslations, setRequestLocale } from "next-intl/server";
import { LessonCode } from "@/components/lesson-code";
import { PracticeWeekStrip } from "@/components/practice/week";
import { Link } from "@/i18n/navigation";
import { requireRole } from "@/lib/auth/viewer";
import { getCurriculum, localTitle } from "@/lib/curriculum";
import { domainClass } from "@/lib/db/domain";
import { pageTitle } from "@/lib/page-title";
import { cairoDay, loadMistakes, loadProgress, loadWeeks } from "@/lib/practice-data";
import { createClient } from "@/lib/supabase/server";

export const generateMetadata = pageTitle("student.practice");

export default async function PracticePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const viewer = await requireRole("student", locale);
  const id = viewer.subjectId ?? "";
  const t = await getTranslations("practice");
  const supabase = await createClient();
  const now = new Date();
  const [{ data: student }, curriculum, progress, mistakes, weeks, { data: terms }] = await Promise.all([
    supabase.from("students").select("grade_level_id, edition").eq("id", id).maybeSingle(),
    getCurriculum(), loadProgress(supabase, id), loadMistakes(supabase), loadWeeks(supabase, [id], now),
    supabase.from("terms").select("lesson_id").limit(1000),
  ]);
  const titleLocale = student?.edition === "ar" ? "ar" : "en";
  const withTerms = new Set((terms ?? []).map((x) => x.lesson_id));
  const units = (curriculum.find((g) => g.id === student?.grade_level_id)?.units ?? [])
    .map((u) => ({ ...u, lessons: u.lessons.filter((l) => progress.has(l.id) || withTerms.has(l.id)) })).filter((u) => u.lessons.length > 0);
  const due = mistakes.filter((m) => m.dueOn <= cairoDay(now)).length;

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div>
        <h1 className="text-3xl font-extrabold sm:text-4xl">{t("title")}</h1>
        {units.length === 0 && <p className="mt-3 text-lg text-pencil">{t("empty")}</p>}
        {progress.size > 0 && (
          <div className="mt-4">
            <p className="text-lg">{t("mixIntro")}</p>
            <Link href="/s/practice/run" className="v2-cta mt-4 w-full sm:w-auto">{t("mix")}</Link>
          </div>
        )}
        {units.map((u) => (
          <section key={u.id} aria-labelledby={`u-${u.id}`} className={`${domainClass(u.domain)} mt-10`}>
            <h2 id={`u-${u.id}`} className="text-xl font-extrabold text-accent"><bdi dir="ltr">{u.code}</bdi> <bdi>{localTitle(u, titleLocale).text}</bdi></h2>
            <ul className="mt-1 divide-y divide-ink/10">
              {u.lessons.map((l) => {
                const p = progress.get(l.id);
                return (
                  <li key={l.id} className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 py-4 sm:grid-cols-[4rem_minmax(0,1fr)_auto]">
                    <LessonCode code={l.code} mastery={p ? p.known / p.total : 0} />
                    <div className="min-w-0"><p className="font-semibold"><bdi>{localTitle(l, titleLocale).text}</bdi></p>{p && <p className="text-pencil">{t("known", { known: p.known, total: p.total })}</p>}</div>
                    <div className="col-span-2 flex gap-3 sm:col-span-1">
                      {p && <Link href={`/s/practice/run?lesson=${l.id}`} className="v2-cta min-h-12! flex-1 px-5! text-base!" aria-label={t("startNamed", { lesson: l.code })}>{t("start")}</Link>}
                      {withTerms.has(l.id) && <Link href={`/s/terms?lesson=${l.id}`} className="v2-cta v2-ghost min-h-12! flex-1 px-5! text-base!">{t("cards.short")}</Link>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <aside className="flex flex-col gap-8 max-lg:order-first">
        <section aria-labelledby="notebook" className="v2-glass p-6">
          <h2 id="notebook" className="text-xl font-extrabold">{t("notebook.title")}</h2>
          <p className="mt-1">{due ? t("notebook.due", { count: due }) : mistakes.length ? t("notebook.later", { count: mistakes.length }) : t("notebook.empty")}</p>
          <div className="mt-4 flex flex-wrap gap-3 empty:hidden">
            {due > 0 && <Link href="/s/practice/run?due=1" className="v2-cta flex-1">{t("notebook.solve")}</Link>}
            {mistakes.length > 0 && <Link href="/s/mistakes" className="v2-cta v2-ghost flex-1">{t("notebook.open")}</Link>}
          </div>
        </section>
        <section aria-labelledby="week">
          <h2 id="week" className="mb-3 text-lg font-extrabold">{t("week.title")}</h2>
          <PracticeWeekStrip week={weeks.get(id) ?? []} />
        </section>
      </aside>
    </div>
  );
}
