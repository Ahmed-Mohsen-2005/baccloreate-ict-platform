import { getTranslations, setRequestLocale } from "next-intl/server";
import { Button, PageTitle, Select, buttonClass } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { loadGradeBook } from "@/lib/grade-book";
import { pageTitle } from "@/lib/page-title";
import { tidy } from "@/lib/questions";
import { createClient } from "@/lib/supabase/server";

export const generateMetadata = pageTitle("teacher.grades");

export default async function GradesPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ group?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { group } = await searchParams;
  const t = await getTranslations("teacher.grades");
  const supabase = await createClient();
  const { data: groups } = await supabase.from("groups").select("id, name").is("archived_at", null).order("name");
  const current = (groups ?? []).find((g) => g.id === group) ?? groups?.[0];
  const book = current ? await loadGradeBook(supabase, current.id) : null;

  return (
    <>
      <PageTitle intro={t("intro")}>{t("title")}</PageTitle>
      {!current && <p className="text-pencil">{t("noGroups")}</p>}
      {current && book && (
        <>
          <form className="mb-6 flex flex-wrap items-center gap-3">
            <Select name="group" aria-label={t("group")} defaultValue={current.id} className="max-w-72">{groups!.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</Select>
            <Button type="submit" variant="secondary">{t("show")}</Button>
            {book.quizzes.length > 0 && <a href={`/api/export/grades?group=${current.id}&lang=${locale}`} className={buttonClass("quiet")}>{t("export")}</a>}
          </form>
          {book.quizzes.length === 0 ? <p className="text-pencil">{t("empty")}</p> : book.students.length === 0 ? <p className="text-pencil">{t("noStudents")}</p> : (
            <div className="overflow-x-auto rounded-[var(--radius-sheet)] border border-ruling bg-surface" tabIndex={0} role="region" aria-label={t("title")}>
              <table className="w-full text-start">
                <thead><tr className="border-b border-ruling align-bottom">
                  <th scope="col" className="sticky start-0 z-10 min-w-36 bg-surface p-3 text-start">{t("student")}</th>
                  {book.quizzes.map((q) => <th key={q.id} scope="col" className="min-w-32 max-w-48 p-3 text-start text-sm font-semibold"><Link href={`/t/quizzes/${q.id}`} className="underline decoration-ruling underline-offset-4"><bdi>{q.title}</bdi></Link>{!q.results_released_at && <span className="block font-normal text-pencil">{t("notReleased")}</span>}</th>)}
                  <th scope="col" className="min-w-24 p-3 text-start">{t("average")}</th>
                </tr></thead>
                <tbody className="divide-y divide-ruling">
                  {book.students.map((s) => (
                    <tr key={s.id}>
                      <th scope="row" className="sticky start-0 z-10 bg-surface p-3 text-start font-semibold"><Link href={`/t/students/${s.id}`} className="no-underline hover:underline">{s.name}</Link></th>
                      {s.cells.map((c, i) => <td key={book.quizzes[i]!.id} className="p-3 tabular-nums">{c ? <><bdi dir="ltr">{tidy(c.score)} / {tidy(c.max)}</bdi>{c.waiting && <span className="block text-sm text-margin">{t("waiting")}</span>}</> : <span className="text-pencil">{t("none")}</span>}</td>)}
                      <td className="p-3 font-extrabold tabular-nums">{s.average === null ? <span className="font-normal text-pencil">{t("none")}</span> : `${Math.round(s.average * 100)}%`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}
