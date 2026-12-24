import { getTranslations, setRequestLocale } from "next-intl/server";
import { Panel } from "@/components/app/panel";
import { Signal } from "@/components/app/signal";
import { Term } from "@/components/term";
import { Input, PageTitle, buttonClass } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { getCurriculum } from "@/lib/curriculum";
import { loadMarks } from "@/lib/follow-up-data";
import { matchesSearch } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";
import { AddStudentForm } from "./add-student-form";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("teacher.students");

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string; filter?: string }> };

export default async function StudentsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { q = "", filter = "all" } = await searchParams;
  const t = await getTranslations("teacher.students");
  const tc = await getTranslations("common");
  const supabase = await createClient();

  const [{ data: students }, { data: groups }, curriculum, marks] = await Promise.all([
    supabase.from("students").select("*").is("deleted_at", null).order("display_name"),
    supabase.from("groups").select("id, name, grade_level_id, venue, archived_at").order("name"),
    getCurriculum(),
    loadMarks(supabase, new Date()),
  ]);
  const groupName = new Map((groups ?? []).map((g) => [g.id, g.name]));
  const gradeById = new Map(curriculum.map((g) => [g.id, g]));

  const all = students ?? [];
  const shown = all.filter((s) => {
    if (filter === "nogroup" && s.group_id) return false;
    const grade = gradeById.get(s.grade_level_id);
    if ((filter === "g10" || filter === "g11") && grade?.code !== filter) return false;
    return matchesSearch(q, [s.display_name, s.external_id, s.phone_e164, s.google_email]);
  });

  const filters = [
    { key: "all", label: t("filterAll") },
    ...[...curriculum].reverse().map((g) => ({ key: g.code, label: locale === "ar" ? g.title_ar : g.title_en })),
    { key: "nogroup", label: t("filterNoGroup") },
  ];

  return (
    <>
      <PageTitle>{t("title")}</PageTitle>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Panel label={t("add")} title={t("add")} className="max-sm:flex-1">
          <AddStudentForm
            grades={[...curriculum].reverse().map((g) => ({ code: g.code, label: (locale === "ar" ? g.title_ar : g.title_en) ?? g.code }))}
            groups={(groups ?? []).filter((g) => !g.archived_at).map((g) => ({ id: g.id, name: g.name, venue: g.venue, grade_code: gradeById.get(g.grade_level_id)?.code ?? "" }))}
          />
        </Panel>
        <Link href="/t/students/import" className={buttonClass("secondary", "max-sm:flex-1")}>{t("import")}</Link>
      </div>
      <div className="mb-4">
        <form className="flex gap-2" role="search">
          <input type="hidden" name="filter" value={filter} />
          <Input name="q" defaultValue={q} placeholder={t("searchPlaceholder")} aria-label={tc("search")} className="min-w-0 flex-1" />
          <button className={buttonClass("secondary")}>{tc("search")}</button>
        </form>
      </div>
      <nav className="mb-4 flex flex-wrap gap-2 text-sm">
        {filters.map((f) => (
          <Link
            key={f.key}
            href={{ pathname: "/t/students", query: { filter: f.key, ...(q ? { q } : {}) } }}
            aria-current={filter === f.key ? "page" : undefined}
            className="inline-flex min-h-11 items-center rounded-full bg-ink/6 px-4 font-semibold no-underline aria-[current=page]:bg-accent aria-[current=page]:text-paper"
          >
            {f.label}
          </Link>
        ))}
      </nav>

      {shown.length === 0 ? (
        <p className="text-pencil">{all.length === 0 ? t("emptyAll") : t("empty")}</p>
      ) : (
        <ul className="divide-y divide-ruling rounded-[var(--radius-sheet)] border border-ruling bg-surface">
          {shown.map((s) => (
            <li key={s.id}>
              <Link href={`/t/students/${s.id}`} className="grid items-center gap-x-5 gap-y-1 px-5 py-4 no-underline hover:bg-accent/8 sm:grid-cols-[minmax(0,1fr)_11rem]">
                <span className="font-display text-lg font-extrabold sm:row-start-1">{s.display_name}</span>
                <Signal marks={marks.get(s.id) ?? []} className="w-44 sm:row-span-2 sm:w-full" />
                <span className="flex flex-wrap gap-x-3 text-sm text-pencil">
                  {s.external_id && <Term>{s.external_id}</Term>}
                  <span>{locale === "ar" ? gradeById.get(s.grade_level_id)?.title_ar : gradeById.get(s.grade_level_id)?.title_en}</span>
                  <span>{s.group_id ? groupName.get(s.group_id) : tc("noGroup")}</span>
                  <span>{tc(s.venue)}</span>
                  {s.status !== "active" && <span>{t(`statuses.${s.status}`)}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
