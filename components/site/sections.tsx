import Image from "next/image";
import { useTranslations } from "next-intl";
import { LessonCode } from "@/components/lesson-code";
import { UnitObject } from "@/components/unit-object";
import { Link } from "@/i18n/navigation";
import { domainClass, type Domain } from "@/lib/db/domain";
import type { Teacher } from "@/lib/teachers";

export type UnitRef = { code: string; domain: Domain; title: string; lang: "ar" | "en"; href: string };
const Heading = ({ id, children }: { id: string; children: React.ReactNode }) => <h2 id={id} className="text-2xl font-extrabold sm:text-3xl">{children}</h2>;

/** Things students already do on a phone, each opened to show the unit behind it. Native disclosure, no script. */
export function Everyday({ units }: { units: UnitRef[] }) {
  const t = useTranslations("landing.everyday");
  const shown = units.filter((u) => t.has(`items.${u.domain}.do`));
  if (shown.length === 0) return null;
  return (
    <section aria-labelledby="everyday-title" className="grid gap-x-14 gap-y-5 pt-10 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:pt-20">
      <div className="lg:sticky lg:top-8 lg:self-start">
        <Heading id="everyday-title">{t("title")}</Heading>
        <p className="mt-3 text-lg text-pencil">{t("lead")}</p>
      </div>
      <div className="border-t border-ink/12">
        {shown.map((u, i) => (
          <details key={u.code} name="everyday" open={i === 1} className={`${domainClass(u.domain)} ev-item`}>
            <summary>
              <span className="min-w-0 flex-1">{t(`items.${u.domain}.do`)}</span>
              <svg viewBox="0 0 24 24" className="ev-plus" aria-hidden><path d="M12 5v14M5 12h14" /></svg>
            </summary>
            <div className="tile ev-body border-0!">
              <div className="w-28 text-accent sm:w-40"><UnitObject domain={u.domain} /></div>
              <div className="min-w-0">
                <p className="max-w-prose text-lg">{t(`items.${u.domain}.behind`)}</p>
                <Link href={u.href} className="mt-1 inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-4">
                  <span>{t("unit", { code: u.code })} <bdi lang={u.lang}>{u.title}</bdi></span>
                </Link>
              </div>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}

/** A small working picture of each feature, not a decoration: it shows what the student will meet. */
function Mini({ kind }: { kind: string }) {
  const t = useTranslations("landing.week");
  if (kind === "checkin")
    return (
      <svg viewBox="0 0 9 9" className="wk-mini size-16" aria-hidden shapeRendering="crispEdges">
        <path fill="currentColor" d="M0 0h3v3H0zM6 0h3v3H6zM0 6h3v3H0zM4 0h1v2H4zM4 3h2v1H4zM0 4h2v1H0zM3 4h1v2H3zM5 5h1v1H5zM7 4h2v1H7zM4 7h1v2H4zM6 6h1v2H6zM8 6h1v1H8zM7 8h2v1H7z" />
      </svg>
    );
  if (kind === "map") return <span aria-hidden className="wk-mini"><LessonCode code="2-1" size="xl" mastery={0.6} /></span>;
  if (kind === "mistakes")
    return <span aria-hidden className="wk-mini flex items-end gap-1.5 font-display font-extrabold">{[1, 3, 7].map((d, i) => <span key={d} className="grid w-9 place-items-center rounded-[10px] bg-accent text-paper" style={{ height: `${2 + i * 0.7}rem` }}>{d}</span>)}</span>;
  if (kind === "terms") return <span aria-hidden className="wk-mini wk-card"><b dir="ltr">Encryption</b><span lang="ar" dir="rtl">التشفير</span></span>;
  return <span aria-hidden dir="ltr" className="wk-mini wk-timer">12:40<small lang={undefined}>{t("saved")}</small></span>;
}

const WEEK = [["class", "checkin", "society"], ["night", "map", "cipher"], ["next", "mistakes", "signal"], ["before", "terms", "protocol"], ["quiz", "timer", "swatch"]] as const;

/** The features in the order a family meets them: what the student does, and what the parent sees the same day. */
export function Week() {
  const t = useTranslations("landing.week");
  return (
    <section aria-labelledby="week-title" className="pt-14 lg:pt-24">
      <Heading id="week-title">{t("title")}</Heading>
      <p className="mt-3 max-w-prose text-lg text-pencil">{t("lead")}</p>
      <ol className="wk mt-6">
        {WEEK.map(([key, kind, domain]) => (
          <li key={key} className={domainClass(domain)}>
            <h3 className="wk-day">{t(`days.${key}.when`)}</h3>
            <div className="wk-student text-accent"><Mini kind={kind} /><p className="min-w-0 text-lg text-ink">{t(`days.${key}.student`)}</p></div>
            <p className="wk-parent"><span className="block text-sm font-semibold text-pencil">{t("parent")}</span>{t(`days.${key}.parent`)}</p>
          </li>
        ))}
      </ol>
      <p className="mt-5 max-w-prose"><strong className="font-extrabold">{t("soonLabel")}</strong> {t("soon")}</p>
    </section>
  );
}

const JOBS: [string, Domain[]][] = [["software", ["protocol", "data"]], ["security", ["cipher", "protocol"]], ["design", ["swatch", "society"]], ["data", ["data", "signal"]], ["ai", ["signal", "neuron"]]];

/** Which units each field of work grows from: a filled dot means the unit belongs to it. */
export function Careers({ units }: { units: UnitRef[] }) {
  const t = useTranslations("landing.careers");
  if (units.length === 0) return null;
  return (
    <section aria-labelledby="careers-title" className="pt-14 lg:pt-24">
      <Heading id="careers-title">{t("title")}</Heading>
      <p className="mt-3 max-w-prose text-lg text-pencil">{t("lead")}</p>
      <ul className="mt-5 border-t border-ink/12">
        {JOBS.map(([key, domains]) => {
          const from = units.filter((u) => domains.includes(u.domain));
          return (
            <li key={key} className="grid items-center gap-x-10 gap-y-3 border-b border-ink/12 py-5 md:grid-cols-[minmax(0,1fr)_auto]">
              <div>
                <h3 className="text-xl font-extrabold"><bdi>{t(`jobs.${key}.name`)}</bdi></h3>
                <p className="mt-1 max-w-prose text-pencil">{t(`jobs.${key}.does`)}</p>
              </div>
              <p>
                <span className="sr-only">{t("from", { units: from.map((u) => `${u.code} ${u.title}`).join(", ") })}</span>
                <span aria-hidden className="flex gap-1.5">
                  {units.map((u) => <span key={u.code} className={`${domainClass(u.domain)} cr-dot`} data-on={from.includes(u)}>{u.code}</span>)}
                </span>
              </p>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-sm text-pencil">{t("legend")}</p>
    </section>
  );
}

export function Teachers({ people }: { people: Teacher[] }) {
  const t = useTranslations("landing");
  if (people.length === 0) return null;
  return (
    <section aria-labelledby="about-title" className="pt-14 lg:pt-24">
      <Heading id="about-title">{t("aboutTitle", { count: people.length })}</Heading>
      <ul className="mt-5 grid gap-9 lg:grid-cols-2 lg:gap-12">
        {people.map((p) => (
          <li key={p.name} className="th-person" data-photo={Boolean(p.photo)}>
            {p.photo && <Image src={p.photo} alt={t("photoOf", { name: p.name })} width={640} height={800} sizes="(min-width: 40rem) 13rem, 7rem" className="th-photo" />}
            <div className="min-w-0 sm:self-end">
              <h3 className="text-xl font-extrabold"><bdi>{p.name}</bdi></h3>
              {p.headline && <p className="mt-1 font-semibold">{p.headline}</p>}
            </div>
            {p.bio && <p className="th-bio">{p.bio}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ParentQuestions() {
  const t = useTranslations("landing.faq");
  return (
    <section aria-labelledby="faq-title" className="grid gap-x-14 gap-y-4 pt-14 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:pt-24">
      <Heading id="faq-title">{t("title")}</Heading>
      <div className="border-t border-ink/12">
        {(["follow", "app", "where", "data"] as const).map((key) => (
          <details key={key} className="ev-item">
            <summary><span className="min-w-0 flex-1">{t(`${key}.q`)}</span><svg viewBox="0 0 24 24" className="ev-plus" aria-hidden><path d="M12 5v14M5 12h14" /></svg></summary>
            <p className="max-w-prose pb-5 text-lg text-pencil">{t(`${key}.a`)}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
