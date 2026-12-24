import { getTranslations, setRequestLocale } from "next-intl/server";
import { ParentHome } from "@/components/app/parent-home";
import { StudentHome } from "@/components/app/student-home";
import { TeacherDashboard } from "@/components/app/teacher-dashboard";
import { LocalizedTitle } from "@/components/localized-title";
import { Journey } from "@/components/site/journey";
import { PublicShell } from "@/components/site/public-shell";
import { RoleTour } from "@/components/site/role-tour";
import { Notice } from "@/components/ui";
import { UnitObject } from "@/components/unit-object";
import { Link } from "@/i18n/navigation";
import { getViewer, homeFor } from "@/lib/auth/viewer";
import { getPublicCurriculum, getSiteSettings, localTitle } from "@/lib/curriculum";
import { domainClass } from "@/lib/db/domain";
import { teachersFrom } from "@/lib/teachers";
import { getDemoPeople } from "./demo/people";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ grade?: string }> };

/** Landing: one word through the curriculum, the app's real screens, the curriculum itself, then who teaches it. */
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

  const people = getDemoPeople(locale);
  const lessonUnit = newest?.units.find((u) => u.domain === "cipher");
  const lesson = lessonUnit?.lessons[0];
  const points = (role: string) => t.raw(`tour.${role}.points`) as string[];
  const panel = (key: "student" | "teacher" | "parent", href: string, screen: React.ReactNode) => ({
    key, href, screen, tab: t(`tour.${key}.tab`), title: t(`tour.${key}.title`), points: points(key), note: t("tour.note"), cta: t(`tour.${key}.cta`),
  });

  return (
    <PublicShell settings={settings} viewer={viewer} locale={locale}>
      <main id="main">
        {offline && <div className="mx-auto max-w-6xl px-5 pt-3"><Notice>{t("offline")}</Notice></div>}
        <Journey
          units={(newest?.units ?? []).map((u) => { const title = localTitle(u, locale); return { code: u.code, domain: u.domain, title: title.text, lang: title.lang, href: `/units/${newest?.code}/${u.code}` }; })}
          intro={
            <>
              <h1 id="hero-title" className="text-[clamp(2rem,5vw,3.5rem)] font-extrabold leading-[1.25]">{t("heroTitle")}</h1>
              <p className="mt-3 max-w-prose text-lg text-pencil">{t("heroLead")}</p>
            </>
          }
        />

        <div className="mx-auto max-w-6xl px-5">
          <section aria-labelledby="tour-title" className="pt-8 lg:pt-16">
            <h2 id="tour-title" className="text-2xl font-extrabold sm:text-3xl">{t("tour.title")}</h2>
            <RoleTour
              label={t("tour.title")}
              panels={[
                panel("student", "/demo/lesson", <StudentHome data={{
                  greeting: t("tour.student.greeting"), group: people.child.group ?? "", marks: people.child.marks, next: people.child.next && { ...people.child.next, joinUrl: null }, checkinOpen: true,
                  lesson: lesson && lessonUnit ? { id: lesson.id, code: lesson.code, title: localTitle(lesson, locale).text, domain: lesson.domain ?? lessonUnit.domain } : null, feedback: null,
                }} />),
                panel("teacher", "/demo/teacher", <TeacherDashboard data={people.dashboard} studentHref="/demo/teacher/student" sessionHref="/demo/teacher/student" />),
                panel("parent", "/demo/parent", <ParentHome kids={[people.child]} contactHref={null} />),
              ]}
            />
            <p className="mt-6 max-w-prose border-t border-ink/12 pt-4"><strong className="font-extrabold">{t("soon.label")}</strong> {t("soon.list")}</p>
          </section>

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

          {teachers.length > 0 && (
            <section aria-labelledby="about-title" className="pt-14 lg:pt-20">
              <h2 id="about-title" className="text-2xl font-extrabold sm:text-3xl">{t("aboutTitle", { count: teachers.length })}</h2>
              <ul className="mt-4 grid gap-6 sm:grid-cols-2 sm:gap-10">
                {teachers.map((p) => (
                  <li key={p.name}>
                    <p className="font-display text-xl font-extrabold">{p.name}</p>
                    {p.bio && <p className="mt-1 max-w-prose whitespace-pre-line text-pencil">{p.bio}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}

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
