"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button, Field, Input, Notice, Select } from "@/components/ui";
import { useRouter } from "@/i18n/navigation";
import { createQuiz } from "./actions";

export function CreateQuizForm({ grades }: { grades: { id: string; label: string }[] }) {
  const t = useTranslations("teacher.quizzes");
  const tq = useTranslations("quiz.kind");
  const tc = useTranslations("common");
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const [saving, start] = useTransition();
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      start(async () => {
        const res = await createQuiz(data).catch(() => ({ ok: false, id: undefined }));
        if (res.ok && res.id) router.push(`/t/quizzes/${res.id}`);
        else setFailed(true);
      });
    }}>
      {failed && <Notice tone="error">{tc("notSaved")}</Notice>}
      <Field id="z-title" label={t("name")}><Input id="z-title" name="title" required maxLength={200} /></Field>
      <Field id="z-kind" label={t("kind")}><Select id="z-kind" name="kind">{(["quiz", "homework", "exam"] as const).map((k) => <option key={k} value={k}>{tq(k)}</option>)}</Select></Field>
      <Field id="z-grade" label={tc("grade")}><Select id="z-grade" name="grade_level_id" defaultValue={grades.at(-1)?.id}>{grades.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}</Select></Field>
      <Button type="submit" disabled={saving} className="self-start">{saving ? tc("loading") : t("createNext")}</Button>
    </form>
  );
}
