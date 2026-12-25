import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Term } from "@/components/term";
import { StudentProfile as ProfileView } from "@/components/app/student-profile";
import { Button, Input, Sheet, buttonClass } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { siteUrl } from "@/lib/site-url";
import { attentionReasons } from "@/lib/follow-up";
import { loadFeedback, loadMarks, toFeedbackItem } from "@/lib/follow-up-data";
import { ChildPractice } from "@/components/practice/child-practice";
import { loadProgress, loadQuizzes, loadWeeks } from "@/lib/practice-data";
import { getCurriculum } from "@/lib/curriculum";
import { gradeOptions, lessonLabels } from "@/lib/lesson-options";
import { createClient } from "@/lib/supabase/server";
import { saveFeedback } from "../../feedback/actions";
import { ActionForm } from "@/components/app/action-form";
import { ConfirmAction } from "@/components/app/confirm-action";
import { linkParent, unlinkParent } from "../actions";
import { StudentForm } from "./student-form";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("teacher.student");

export default async function StudentProfile({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("teacher.students");
  const tf = await getTranslations("follow.profile");
  const format = await getFormatter();
  const supabase = await createClient();

  const { data: student } = await supabase.from("students").select("*").eq("id", id).is("deleted_at", null).maybeSingle();
  if (!student) notFound();

  const [{ data: groups }, { data: grade }, { data: links }, { data: consents }, { data: code }] = await Promise.all([
    supabase.from("groups").select("id, name").eq("grade_level_id", student.grade_level_id).is("archived_at", null).order("name"),
    supabase.from("grade_levels").select("editions, title_ar, title_en").eq("id", student.grade_level_id).single(),
    supabase.from("guardianships").select("parent_id").eq("student_id", id),
    supabase.from("consents").select("*").eq("student_id", id).order("given_at"),
    supabase.from("access_codes").select("issued_at").eq("subject_type", "student").eq("subject_id", id).is("revoked_at", null).maybeSingle(),
  ]);
  const { data: parents } = await supabase
    .from("parents")
    .select("id, phone_e164, email")
    .in("id", (links ?? []).map((l) => l.parent_id));

  const now = new Date();
  const [allMarks, notes, quizzes, weeks, progress, curriculum] = await Promise.all([
    loadMarks(supabase, now, id), loadFeedback(supabase, [id]), loadQuizzes(supabase, id), loadWeeks(supabase, [id], now), loadProgress(supabase, id), getCurriculum(),
  ]);
  const labels = lessonLabels(gradeOptions(curriculum, locale));
  // Judged only on lessons with enough answers to mean something.
  const weak = [...progress].filter(([, p]) => p.seen >= 3 && p.known / p.seen < 0.6).sort((a, b) => a[1].known / a[1].seen - b[1].known / b[1].seen).slice(0, 4);
  const marks = allMarks.get(id) ?? [];
  const lastSent = notes.find((n) => n.row.audience !== "private");
  const phones = (parents ?? []).map((p) => p.phone_e164);
  const share = { studentName: student.display_name.split(" ")[0] ?? student.display_name, phones, url: `${siteUrl()}/p` };
  const gradeTitle = (locale === "ar" ? grade?.title_ar : grade?.title_en) ?? "";
  const groupTitle = (groups ?? []).find((g) => g.id === student.group_id)?.name;

  return (
    <ProfileView
      save={saveFeedback}
      data={{
        id,
        name: student.display_name,
        subtitle: [gradeTitle, groupTitle].filter(Boolean).join(locale === "ar" ? "، " : ", "),
        marks,
        reasons: attentionReasons({ marks, lastFeedbackAt: lastSent ? new Date(lastSent.row.created_at) : null, now }),
        parentLinks: phones.map((p) => `https://wa.me/${p.replace(/\D/g, "")}`),
        feedback: notes.map((n) => toFeedbackItem(n, share)),
      }}
    >
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <ChildPractice data={{ quizzes, week: weeks.get(id) ?? [] }} audience="teacher" />
        <section aria-labelledby="weak-title">
          <h2 id="weak-title" className="text-xl font-extrabold">{tf("weakTitle")}</h2>
          {weak.length === 0 && <p className="mt-1 text-pencil">{tf("weakEmpty")}</p>}
          <ul className="mt-2 divide-y divide-ruling">{weak.map(([lesson, p]) => <li key={lesson} className="py-3"><p className="font-semibold">{labels.get(lesson)}</p><p className="text-pencil">{tf("weakLine", { known: p.known, seen: p.seen })}</p></li>)}</ul>
        </section>
      </div>
      <details>
      <summary className="min-h-11 cursor-pointer py-2 text-xl font-extrabold">{tf("details")}</summary>
      <div className="mt-4 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Sheet>
          <h2 className="mb-4 text-lg font-extrabold">{t("profile")}</h2>
          <StudentForm student={student} groups={groups ?? []} editions={grade?.editions ?? ["en"]} />
        </Sheet>

        <div className="flex flex-col gap-6">
          <Sheet>
            <h2 className="text-lg font-extrabold">{t("codes")}</h2>
            <p className="mt-1 text-pencil">
              {code ? t("codeActive", { date: format.dateTime(new Date(code.issued_at), { dateStyle: "medium" }) }) : t("codeNone")}
            </p>
            <Link href={{ pathname: "/t/codes", query: parents?.[0] ? { family: parents[0].id } : { show: "all" } }} className={buttonClass("secondary", "mt-3")}>
              {t("sendCodes")}
            </Link>
          </Sheet>

          <Sheet>
            <h2 className="text-lg font-extrabold">{t("parents")}</h2>
            <ul className="mt-2 flex flex-col gap-1">
              {(parents ?? []).map((p) => (
                <li key={p.id} className="flex flex-col">
                  <Term>{p.phone_e164}</Term>
                  {p.email && (
                    <span className="text-xs text-pencil">
                      <Term>{p.email}</Term>
                    </span>
                  )}
                  <span className="-ms-2"><ConfirmAction action={unlinkParent} fields={{ student_id: id, parent_id: p.id }} label={t("unlink")} ariaLabel={t("unlinkNamed", { phone: p.phone_e164 })} title={t("unlinkTitle")} body={t("unlinkBody", { phone: p.phone_e164, name: student.display_name })} confirm={t("unlink")} done={t("unlinked")} variant="quiet" /></span>
                </li>
              ))}
            </ul>
            <ActionForm action={linkParent} done={t("linked")} resetOnDone className="mt-4 flex flex-col gap-2 border-t border-ruling pt-4">
              <input type="hidden" name="student_id" value={id} />
              <label className="font-semibold">{t("linkLabel")}<Input name="phone" type="tel" inputMode="tel" dir="ltr" required autoComplete="off" /></label>
              <Button type="submit" variant="secondary" className="self-start">{t("link")}</Button>
            </ActionForm>
          </Sheet>

          <Sheet>
            <h2 className="text-lg font-extrabold">{t("consents")}</h2>
            <ul className="mt-2 flex flex-col gap-2 text-sm">
              {(consents ?? []).map((c) => (
                <li key={c.id}>
                  <span className="font-semibold">{t(`consentMethods.${c.method}`)}</span>
                  <span className="block text-xs text-pencil">{format.dateTime(new Date(c.given_at), { dateStyle: "medium", timeStyle: "short" })}</span>
                </li>
              ))}
            </ul>
          </Sheet>
        </div>
      </div>
      </details>
    </ProfileView>
  );
}
