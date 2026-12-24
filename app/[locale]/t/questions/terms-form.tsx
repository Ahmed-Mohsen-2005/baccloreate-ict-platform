"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { useClosePanel } from "@/components/app/panel";
import { useToast } from "@/components/app/toast";
import { LessonSelect } from "@/components/practice/lesson-select";
import { Button, Field, Notice, Textarea } from "@/components/ui";
import type { GradeOption } from "@/lib/lesson-options";
import { readTerms } from "@/lib/questions";
import { saveTerms } from "./actions";

/** Paste the Key Terms Glossary table straight from Word or Excel and see at once how it was read. */
export function TermsForm({ grades, lessonId }: { grades: GradeOption[]; lessonId?: string }) {
  const t = useTranslations("teacher.questions.terms");
  const tq = useTranslations("teacher.questions");
  const tc = useTranslations("common");
  const toast = useToast();
  const close = useClosePanel();
  const [text, setText] = useState("");
  const [failed, setFailed] = useState(false);
  const [saving, start] = useTransition();
  const { terms, bad } = readTerms(text);
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      start(async () => {
        const { ok } = await saveTerms(data).catch(() => ({ ok: false }));
        setFailed(!ok);
        if (ok) { toast({ text: tc("saved") }); close(); }
      });
    }}>
      {failed && <Notice tone="error">{tc("notSaved")}</Notice>}
      <Field id="t-lesson" label={tq("lesson")}><LessonSelect id="t-lesson" name="lesson_id" grades={grades} defaultValue={lessonId} /></Field>
      <Field id="t-text" label={t("paste")} hint={t("hint")}><Textarea id="t-text" name="terms" dir="ltr" required value={text} onChange={(e) => setText(e.target.value)} className="min-h-48" /></Field>
      {text.trim() && (
        <div aria-live="polite">
          {bad.length > 0 && <p className="font-semibold text-margin">{t("bad", { lines: bad.slice(0, 8).join(", ") })}</p>}
          {terms[0] && <p className="text-pencil">{t("read", { count: terms.length })} <bdi className="text-ink">{terms[0].term_en}</bdi> = <bdi className="text-ink">{terms[0].term_ar || terms[0].definition_en || terms[0].definition_ar}</bdi></p>}
        </div>
      )}
      <Button type="submit" disabled={saving || terms.length === 0 || bad.length > 0} className="self-start">{saving ? tc("loading") : t("save", { count: terms.length })}</Button>
    </form>
  );
}
