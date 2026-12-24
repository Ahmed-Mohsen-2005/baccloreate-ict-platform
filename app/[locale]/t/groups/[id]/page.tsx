import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ConfirmAction } from "@/components/app/confirm-action";
import { Panel } from "@/components/app/panel";
import { Signal } from "@/components/app/signal";
import { PageTitle } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { getCurriculum } from "@/lib/curriculum";
import { parseSchedule } from "@/lib/db/domain";
import { loadMarks } from "@/lib/follow-up-data";
import { createClient } from "@/lib/supabase/server";
import { archiveGroup } from "../actions";
import { GroupForm } from "../group-form";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("teacher.groups");

export default async function GroupEditPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("teacher.groups");
  const supabase = await createClient();
  const [{ data: group }, { data: students }, curriculum, marks] = await Promise.all([
    supabase.from("groups").select("*").eq("id", id).maybeSingle(),
    supabase.from("students").select("id, display_name").eq("group_id", id).eq("status", "active").is("deleted_at", null).order("display_name"),
    getCurriculum(),
    loadMarks(supabase, new Date()),
  ]);
  if (!group) notFound();
  const grades = curriculum.map((g) => ({ id: g.id, label: (locale === "ar" ? g.title_ar : g.title_en) ?? g.code, editions: g.editions }));

  return (
    <>
      <PageTitle intro={t("studentsCount", { count: students?.length ?? 0 })}>{group.name}</PageTitle>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Panel label={t("edit")} title={t("edit")} variant="secondary">
          <GroupForm grades={grades} group={{ ...group, schedule: parseSchedule(group.schedule) }} />
        </Panel>
        <ConfirmAction
          action={archiveGroup}
          fields={{ id: group.id }}
          label={t("archive")}
          title={t("archiveNamed", { name: group.name })}
          body={t("archiveBody")}
          confirm={t("archive")}
          done={t("archived")}
          href="/t/groups"
        />
      </div>
      {(students ?? []).length === 0 ? (
        <p className="text-pencil">{t("noMembers")}</p>
      ) : (
        <ul className="divide-y divide-ruling rounded-[var(--radius-sheet)] border border-ruling bg-surface">
          {(students ?? []).map((s) => (
            <li key={s.id}>
              <Link href={`/t/students/${s.id}`} className="grid items-center gap-x-5 gap-y-1 px-5 py-4 no-underline hover:bg-accent/8 sm:grid-cols-[minmax(0,1fr)_11rem]">
                <span className="font-display text-lg font-extrabold">{s.display_name}</span>
                <Signal marks={marks.get(s.id) ?? []} className="w-44 sm:w-full" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
