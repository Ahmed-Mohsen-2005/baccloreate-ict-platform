import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LessonCode } from "@/components/lesson-code";
import { LocalizedTitle } from "@/components/localized-title";
import { KeyGame } from "@/components/site/key-game";
import { PublicShell } from "@/components/site/public-shell";
import { UnitObject } from "@/components/unit-object";
import { Link } from "@/i18n/navigation";
import { getViewer, homeFor } from "@/lib/auth/viewer";
import { getPublicCurriculum, getSiteSettings, localTitle } from "@/lib/curriculum";
import { domainClass } from "@/lib/db/domain";

type Props = { params: Promise<{ locale: string; grade: string; code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, grade: gradeCode, code } = await params;
  const { grades } = await getPublicCurriculum();
  const unit = grades.find((g) => g.code === gradeCode)?.units.find((u) => u.code === decodeURIComponent(code));
  return unit ? { title: localTitle(unit, locale).text } : {};
}

/** Public unit page: every lesson by name, and on Cybersecurity units an optional find-the-key game. */
export default async function UnitPage({ params }: Props) {
  const { locale, grade: gradeCode, code } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("landing");
  const tu = await getTranslations("unitPage");
  const tc = await getTranslations("common");

  const [{ grades: curriculum }, settings, viewer] = await Promise.all([getPublicCurriculum(), getSiteSettings(), getViewer()]);
  const grade = curriculum.find((g) => g.code === gradeCode);
  const unit = grade?.units.find((u) => u.code === decodeURIComponent(code));
  if (!grade || !unit) notFound();

  const title = localTitle(unit, locale);
  const lessons = unit.lessons.map((l) => ({ ...l, title: localTitle(l, locale) }));
  // The prototype lesson covers this unit (Grade 11, Cybersecurity).
  const hasDemo = grade.code === "g11" && unit.domain === "cipher";

  return (
    <PublicShell settings={settings} viewer={viewer} locale={locale}>
      <main id="main" className={`${domainClass(unit.domain)} mx-auto w-full max-w-6xl px-5 pt-3`}>
        <Link href={{ pathname: "/", query: { grade: grade.code } }} className="inline-flex min-h-11 items-center text-pencil underline underline-offset-4">
          {tu("back")}
        </Link>

        <div className="mt-2 grid items-start gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
          <header className="lg:sticky lg:top-8">
            <div className="tile max-w-44 border-0! text-accent lg:max-w-none"><UnitObject domain={unit.domain} /></div>
            <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">
              <span className="text-accent">{unit.code}</span> <LocalizedTitle {...title} />
            </h1>
            <p className="mt-2 flex flex-wrap gap-x-4 text-pencil">
              <span>{t("lessonsCount", { count: lessons.length })}</span>
              {unit.term ? <span>{t("term", { n: unit.term })}</span> : null}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href={viewer?.role ? homeFor(viewer.role) : "/login"} className="v2-cta">{tu("openLogin")}</Link>
              {hasDemo && <Link href="/demo/lesson" className="v2-cta v2-ghost">{tu("demo")}</Link>}
            </div>
          </header>

          <section aria-labelledby="lessons-title" className="min-w-0">
            <h2 id="lessons-title" className="text-xl font-extrabold">{tu("lessonsTitle")}</h2>
            <ol className="mt-3 divide-y divide-ink/12 border-y border-ink/12">
              {lessons.map((lesson) => {
                const page = locale === "ar" ? (lesson.page_ar ?? lesson.page_en) : lesson.page_en;
                return (
                  <li key={lesson.id} className={`${domainClass(lesson.domain ?? unit.domain)} flex items-center gap-4 py-4`}>
                    <span className="w-20 shrink-0"><LessonCode code={lesson.code} size="lg" /></span>
                    <span className="min-w-0 flex-1 text-lg font-semibold"><LocalizedTitle {...lesson.title} /></span>
                    {page ? <span className="shrink-0 text-xs text-pencil">{tc("page", { page })}</span> : null}
                  </li>
                );
              })}
            </ol>
            {unit.domain === "cipher" && lessons.length > 0 && <KeyGame titles={lessons.map((l) => l.title.text)} lang={title.lang} />}
          </section>
        </div>
      </main>
    </PublicShell>
  );
}
