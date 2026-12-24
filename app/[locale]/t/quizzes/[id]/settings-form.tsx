import { useTranslations } from "next-intl";
import { ActionForm } from "@/components/app/action-form";
import { Button, Field, Input, Select } from "@/components/ui";
import { isoToCairo } from "@/lib/cairo";
import type { QuizRow } from "@/lib/db/types";
import { saveQuizSettings } from "../actions";

export function QuizSettings({ quiz, groups, chosen, bothEditions }: { quiz: QuizRow; groups: { id: string; name: string }[]; chosen: string[]; bothEditions: boolean }) {
  const t = useTranslations("teacher.quizzes");
  const tq = useTranslations("quiz.kind");
  const tc = useTranslations("common");
  return (
    <ActionForm action={saveQuizSettings} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={quiz.id} />
      <Field id="s-title" label={t("name")}><Input id="s-title" name="title" required maxLength={200} defaultValue={quiz.title} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="s-kind" label={t("kind")}><Select id="s-kind" name="kind" defaultValue={quiz.kind}>{(["quiz", "homework", "exam"] as const).map((k) => <option key={k} value={k}>{tq(k)}</option>)}</Select></Field>
        <Field id="s-minutes" label={t("minutes")} hint={t("minutesHint")}><Input id="s-minutes" name="duration_minutes" type="number" inputMode="numeric" min={1} max={300} defaultValue={quiz.duration_minutes ?? ""} /></Field>
        <Field id="s-opens" label={t("opensAt")}><Input id="s-opens" name="opens_at" type="datetime-local" dir="ltr" defaultValue={isoToCairo(quiz.opens_at)} /></Field>
        <Field id="s-closes" label={t("closesAt")} hint={t("closesHint")}><Input id="s-closes" name="closes_at" type="datetime-local" dir="ltr" defaultValue={isoToCairo(quiz.closes_at)} /></Field>
        {bothEditions && (
          <Field id="s-edition" label={tc("edition")}><Select id="s-edition" name="edition" defaultValue={quiz.edition ?? ""}><option value="">{t("bothEditions")}</option><option value="en">{tc("editionEn")}</option><option value="ar">{tc("editionAr")}</option></Select></Field>
        )}
      </div>
      {groups.length > 0 && (
        <fieldset>
          <legend className="font-semibold">{t("groups")}</legend>
          <p className="text-sm text-pencil">{t("groupsHint")}</p>
          <div className="flex flex-wrap gap-x-6">
            {groups.map((g) => <label key={g.id} className="flex min-h-11 items-center gap-2"><input type="checkbox" name="groupIds" value={g.id} defaultChecked={chosen.includes(g.id)} className="size-5" />{g.name}</label>)}
          </div>
        </fieldset>
      )}
      <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="shuffle" defaultChecked={quiz.shuffle} className="size-5 shrink-0" />{t("shuffle")}</label>
      <Button type="submit" variant="secondary" className="self-start">{tc("save")}</Button>
    </ActionForm>
  );
}
