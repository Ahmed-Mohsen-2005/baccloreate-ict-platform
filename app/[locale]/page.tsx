import { getTranslations, setRequestLocale } from "next-intl/server";
import { LocalizedTitle } from "@/components/localized-title";
import { Journey } from "@/components/site/journey";
import { PublicShell } from "@/components/site/public-shell";
import { Careers, Everyday, ParentQuestions, Teachers, Week } from "@/components/site/sections";
import { TrainModel } from "@/components/site/train-model";
import { Notice } from "@/components/ui";
import { UnitObject } from "@/components/unit-object";
import { Link } from "@/i18n/navigation";
import { getViewer, homeFor } from "@/lib/auth/viewer";
import { getPublicCurriculum, getSiteSettings, localTitle } from "@/lib/curriculum";
import { domainClass } from "@/lib/db/domain";
import { teachersFrom } from "@/lib/teachers";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ grade?: string }> };

/** Landing: one word through the curriculum, the subject in daily life, a model to train, a week on the platform, then the curriculum, where it leads and who teaches it. */
export default async function Home({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { grade: gradeParam } = await searchParams;
  const t = await getTranslations("landing");

  const [{ grades: curriculum, offline }, settings, viewer] = await Promise.all([getPublicCurriculum(), getSiteSettings(), getViewer()]);
  const grades = [...curriculum].reverse(); // Grade 11 first
  const newest = grades[0];
  const selected = grades.find((g) => g.code === gradeParam) ?? newest;
  const teachers = teachersFrom(settings, locale);
  const home = viewer?.role ? homeFor(viewer.role) : "/login";

  const units = (newest?.units ?? []).map((u) => { const title = localTitle(u, locale); return { code: u.code, domain: u.domain, title: title.text, lang: title.lang, href: `/units/${newest?.code}/${u.code}` }; });

  return (
    <PublicShell settings={settings} viewer={viewer} locale={locale}>
      <main id="main">
        {offline && <div className="mx-auto max-w-6xl px-5 pt-3"><Notice>{t("offline")}</Notice></div>}
        <Journey
          units={units}
          intro={
            <>
              <h1 id="hero-title" className="text-[clamp(2rem,5vw,3.5rem)] font-extrabold leading-[1.25]">{t("heroTitle")}</h1>
              <p className="mt-3 max-w-prose text-lg text-pencil">{t("heroLead")}</p>
            </>
          }
        />

        <div className="mx-auto max-w-6xl px-5">
          <Everyday units={units} />

          <section aria-labelledby="train-title" className="domain-neuron v2-glass mt-14 p-5 sm:p-10 lg:mt-24">
            <TrainModel />
          </section>

          <Week />

          <Teachers people={teachers} />

          <section aria-labelledby="units-title" className="pt-14 lg:pt-20">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
              <h2 id="units-title" className="text-2xl font-extrabold sm:text-3xl">{t("unitsTitle")}</h2>
              <nav aria-label={t("gradeNav")} className="flex gap-1 rounded-[18px] bg-ink/7 p-1">
                {grades.map((g) => (
                  <Link key={g.code} href={{ pathname: "/", query: { grade: g.code } }} scroll={false} aria-current={g.code === selected?.code ? "true" : undefined}
                    className="inline-flex min-h-11 items-center rounded-[14px] px-4 font-semibold no-underline aria-[current=true]:bg-ink aria-[current=true]:text-paper">
                    {locale === "ar" ? g.title_ar : g.title_en}
                  </Link>
                ))}
              </nav>
            </div>
            {selected?.editions.length === 1 && <p className="mt-2 text-sm text-pencil">{t("englishOnly")}</p>}
            <ol className="mt-4 grid gap-x-10 sm:grid-cols-2">
              {(selected?.units ?? []).map((unit) => (
                <li key={unit.id} className={`${domainClass(unit.domain)} border-b border-ink/12`}>
                  <Link href={`/units/${selected?.code}/${unit.code}`} className="unit-row flex min-h-[4.75rem] items-center gap-4 py-2 no-underline">
                    <span className="w-9 shrink-0 text-center font-display text-2xl font-extrabold text-accent">{unit.code}</span>
                    <span className="min-w-0 flex-1 leading-snug">
                      <span className="font-semibold"><LocalizedTitle {...localTitle(unit, locale)} /></span>
                      <span className="block text-sm text-pencil">{t("lessonsCount", { count: unit.lessons.length })}</span>
                    </span>
                    <span className="w-16 shrink-0 text-accent"><UnitObject domain={unit.domain} /></span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>

          <Careers units={units} />
          <ParentQuestions />

          <section aria-labelledby="start-title" className="v2-glass mt-14 p-6 sm:p-10 lg:mt-20">
            <h2 id="start-title" className="text-2xl font-extrabold sm:text-3xl">{t("startTitle")}</h2>
            <p className="mt-2 max-w-prose text-pencil">{t("startBody")}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href={home} className="v2-cta w-full sm:w-auto">{t("ctaLogin")}</Link>
              <Link href="/join" className="v2-cta v2-ghost w-full sm:w-auto">{t("ctaJoin")}</Link>
            </div>
          </section>
        </div>
      </main>
    </PublicShell>
  );
}
