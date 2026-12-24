import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { ConfirmAction } from "@/components/app/confirm-action";
import { Panel } from "@/components/app/panel";
import { PageTitle } from "@/components/ui";
import { getCurriculum } from "@/lib/curriculum";
import { ltrCode } from "@/lib/digits";
import { createClient } from "@/lib/supabase/server";
import { deleteMaterial } from "./actions";
import { MaterialForm, type FormGrade } from "./material-form";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("teacher.materials");

export default async function MaterialsPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ lesson?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { lesson } = await searchParams;
  const t = await getTranslations("teacher.materials");
  const tk = await getTranslations("materials.kind");
  const tc = await getTranslations("common");
  const format = await getFormatter();
  const supabase = await createClient();

  const [curriculum, { data: groups }, { data: items }, { data: restricted }] = await Promise.all([
    getCurriculum(),
    supabase.from("groups").select("id, name, grade_level_id").is("archived_at", null).order("name"),
    supabase.from("materials").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.from("material_groups").select("material_id"),
  ]);
  const grades: FormGrade[] = curriculum.map((g) => ({
    id: g.id,
    label: (locale === "ar" ? g.title_ar : g.title_en) ?? g.code,
    editions: g.editions,
    lessons: g.units.flatMap((u) => u.lessons.map((l) => ({ id: l.id, label: `${ltrCode(l.code)} ${(locale === "ar" && l.title_ar) || l.title_en}` }))),
    groups: (groups ?? []).filter((x) => x.grade_level_id === g.id).map((x) => ({ id: x.id, name: x.name })),
  }));
  const lessonLabel = new Map(grades.flatMap((g) => g.lessons.map((l) => [l.id, l.label] as const)));
  const restrictedIds = new Set((restricted ?? []).map((r) => r.material_id));
  const now = new Date();

  return (
    <>
      <PageTitle intro={t("intro")}>{t("title")}</PageTitle>
      {/* Coming from a class, the form opens on that lesson. */}
      <Panel label={t("add")} title={t("add")} defaultOpen={Boolean(lesson && lessonLabel.has(lesson))} className="mb-6">
        <MaterialForm grades={grades} lessonId={lesson} />
      </Panel>
          {(items ?? []).length === 0 ? (
            <p className="text-pencil">{t("empty")}</p>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {(items ?? []).map((m) => (
                <li key={m.id} className="flex flex-col rounded-[var(--radius-sheet)] border border-ruling bg-surface p-4">
                  <p className="flex flex-wrap gap-x-3 text-sm text-pencil">
                    <span>{tk(m.kind)}</span>
                    {m.lesson_id && <bdi>{lessonLabel.get(m.lesson_id)}</bdi>}
                  </p>
                  <p className="mt-1 text-lg font-extrabold">{m.title}</p>
                  <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-pencil">
                    {m.release_at && new Date(m.release_at) > now && (
                      <span>{t("scheduled", { date: format.dateTime(new Date(m.release_at), { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" }) })}</span>
                    )}
                    {restrictedIds.has(m.id) && <span>{t("restricted")}</span>}
                    {m.watermark && <span>{t("watermarked")}</span>}
                  </p>
                  <div className="mt-auto flex items-center gap-3 pt-2">
                    {m.kind !== "note" && (
                      <a href={`/api/materials/${m.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
                        {t("open")}
                      </a>
                    )}
                    <ConfirmAction
                      action={deleteMaterial}
                      fields={{ id: m.id }}
                      label={tc("delete")}
                      ariaLabel={t("deleteNamed", { title: m.title })}
                      title={t("deleteNamed", { title: m.title })}
                      body={t(m.storage_key ? "deleteFileBody" : "deleteBody")}
                      confirm={tc("delete")}
                      done={tc("deleted")}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
    </>
  );
}
