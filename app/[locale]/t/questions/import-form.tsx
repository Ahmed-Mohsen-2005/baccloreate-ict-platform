"use client";

import { useActionState, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { keepValues } from "@/components/app/action-form";
import { useClosePanel } from "@/components/app/panel";
import { useToast } from "@/components/app/toast";
import { LessonSelect } from "@/components/practice/lesson-select";
import { Button, Field, Input, Notice, Select } from "@/components/ui";
import { useRouter } from "@/i18n/navigation";
import type { GradeOption } from "@/lib/lesson-options";
import type { QuestionFile } from "@/lib/questions";
import { checkQuestionFile, importQuestions, type FileCheck } from "./actions";

/** Pick the file, see what was read, correct the lesson of any question, save. Nothing is stored before the last step. */
export function ImportForm({ grades }: { grades: GradeOption[] }) {
  const t = useTranslations("teacher.questions.import");
  const ti = useTranslations("teacher.import.fileErrors");
  const tc = useTranslations("common");
  const [check, checkAction, checking] = useActionState<FileCheck, FormData>(checkQuestionFile, { status: "idle" });
  return (
    <div className="flex flex-col gap-5">
      <form {...keepValues(checkAction)} className="flex flex-col gap-3">
        <Field id="q-file" label={t("file")} hint={t("fileHint")}>
          <input id="q-file" name="file" type="file" required accept=".xlsx,.csv" className="block w-full text-base file:me-3 file:min-h-12 file:rounded-[var(--radius-control)] file:border file:border-ink file:bg-surface file:px-4 file:font-semibold" />
        </Field>
        <Button type="submit" variant={check.status === "checked" ? "secondary" : "primary"} disabled={checking} className="self-start">{checking ? tc("loading") : t("check")}</Button>
      </form>
      {check.status === "fileError" && <Notice tone="error">{ti(check.code)}</Notice>}
      {check.status === "checked" && (check.file.missing.length > 0
        ? <Notice tone="error">{t("missing", { columns: check.file.missing.join(", ") })}</Notice>
        : <Review key={check.key} file={check.file} grades={grades} />)}
    </div>
  );
}

function Review({ file, grades }: { file: QuestionFile; grades: GradeOption[] }) {
  const t = useTranslations("teacher.questions.import");
  const tt = useTranslations("teacher.questions");
  const tc = useTranslations("common");
  const toast = useToast();
  const close = useClosePanel();
  const router = useRouter();
  const [gradeId, setGradeId] = useState((grades.find((g) => g.editions.includes(file.edition) && g.editions.length > 1) ?? grades[0])?.id ?? "");
  const [edition, setEdition] = useState(file.edition);
  const [lesson, setLesson] = useState("");
  const [own, setOwn] = useState<Record<number, string>>({});
  const [asQuiz, setAsQuiz] = useState(true);
  const [title, setTitle] = useState("");
  const [failed, setFailed] = useState(false);
  const [saving, start] = useTransition();
  const chosen = grades.filter((g) => g.id === gradeId);
  const lessonOf = (row: number) => own[row] || lesson;
  const ready = file.drafts.length > 0 && file.drafts.every((d) => lessonOf(d.row)) && (!asQuiz || title.trim());

  const save = () =>
    start(async () => {
      setFailed(false);
      const res = await importQuestions({
        edition: chosen[0]?.editions.includes(edition) ? edition : "en",
        quizTitle: asQuiz ? title.trim() : null,
        rows: file.drafts.map(({ row, ...d }) => ({ ...d, lesson_id: lessonOf(row) })),
      }).catch(() => ({ ok: false as const }));
      if (!res.ok) return setFailed(true);
      if (asQuiz && !res.quizId) toast({ text: t("quizFailed"), tone: "error" });
      else toast({ text: t("done", { added: res.added, reused: res.reused }) });
      close();
      if (res.quizId) router.push(`/t/quizzes/${res.quizId}`);
    });

  return (
    <div className="flex flex-col gap-4 border-t border-ruling pt-4">
      <p className="font-semibold">{t("read", { count: file.drafts.length })}</p>
      {file.issues.length > 0 && (
        <ul className="flex flex-col gap-1 rounded-[var(--radius-control)] border border-ruling p-3 text-sm">
          {file.issues.map((i) => (
            <li key={`${i.row}-${i.code}`} className={i.blocking ? "font-semibold text-margin" : "text-pencil"}>{t("row", { n: i.row })} {t(`issues.${i.code}`, { value: i.value ?? "" })}</li>
          ))}
        </ul>
      )}
      {file.drafts.length > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="i-grade" label={tc("grade")}>
              <Select id="i-grade" value={gradeId} onChange={(e) => { setGradeId(e.target.value); setLesson(""); setOwn({}); }}>
                {grades.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
              </Select>
            </Field>
            {(chosen[0]?.editions.length ?? 0) > 1 && (
              <Field id="i-edition" label={tc("edition")}>
                <Select id="i-edition" value={edition} onChange={(e) => setEdition(e.target.value === "ar" ? "ar" : "en")}>
                  <option value="en">{tc("editionEn")}</option><option value="ar">{tc("editionAr")}</option>
                </Select>
              </Field>
            )}
          </div>
          <Field id="i-lesson" label={t("lesson")} hint={t("lessonHint")}>
            <LessonSelect id="i-lesson" grades={chosen} empty={t("chooseLesson")} value={lesson} onChange={(e) => setLesson(e.target.value)} />
          </Field>
          <details className="rounded-[var(--radius-control)] border border-ruling">
            <summary className="flex min-h-12 cursor-pointer items-center px-3 font-semibold">{t("perQuestion")}</summary>
            <ol className="divide-y divide-ruling border-t border-ruling">
              {file.drafts.map((d) => (
                <li key={d.row} className="flex flex-col gap-2 p-3">
                  <p dir="auto" className="line-clamp-2">{d.stem}</p>
                  <div className="flex items-center gap-3">
                    <span className="shrink-0 text-sm text-pencil">{tt(`types.${d.type}`)}</span>
                    <LessonSelect aria-label={t("lessonOf", { n: d.row })} grades={chosen} empty={t("sameLesson")} value={own[d.row] ?? ""} onChange={(e) => setOwn((o) => ({ ...o, [d.row]: e.target.value }))} />
                  </div>
                </li>
              ))}
            </ol>
          </details>
          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" checked={asQuiz} onChange={(e) => setAsQuiz(e.target.checked)} className="size-5 shrink-0" />
            <span><span className="font-semibold">{t("asQuiz")}</span> <span className="text-sm text-pencil">{t("asQuizHint")}</span></span>
          </label>
          {asQuiz && (
            <Field id="i-title" label={t("quizTitle")}><Input id="i-title" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} /></Field>
          )}
          {failed && <Notice tone="error">{tc("notSaved")}</Notice>}
          <Button type="button" disabled={!ready || saving} onClick={save} className="self-start">{saving ? tc("loading") : t("save", { count: file.drafts.length })}</Button>
        </>
      )}
    </div>
  );
}
