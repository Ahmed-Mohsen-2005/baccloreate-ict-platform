"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { useClosePanel } from "@/components/app/panel";
import { useToast } from "@/components/app/toast";
import { LessonSelect } from "@/components/practice/lesson-select";
import { Button, Field, Input, Notice, Select, Textarea } from "@/components/ui";
import type { Edition, QuestionType } from "@/lib/db/types";
import type { GradeOption } from "@/lib/lesson-options";
import type { AnswerKey } from "@/lib/questions";
import { saveQuestion } from "./actions";

export type EditableQuestion = {
  id: string; lesson_id: string; topic_id: string | null; style_id: string | null; type: QuestionType; edition: Edition; stem: string; options: string[]; answer: AnswerKey; explanation: string | null; difficulty: number; seconds: number; practice: boolean;
};
export type TopicOption = { id: string; lesson_id: string; label: string };
const TYPES: QuestionType[] = ["mcq", "multi", "fill", "open"];

export function QuestionForm({ grades, topics, styles, question, lessonId }: { grades: GradeOption[]; topics: TopicOption[]; styles: { id: string; label: string }[]; question?: EditableQuestion; lessonId?: string }) {
  const t = useTranslations("teacher.questions");
  const tc = useTranslations("common");
  const toast = useToast();
  const close = useClosePanel();
  const [type, setType] = useState<QuestionType>(question?.type ?? "mcq");
  const [lesson, setLesson] = useState(question?.lesson_id ?? lessonId ?? grades[0]?.units[0]?.lessons[0]?.id ?? "");
  const [failed, setFailed] = useState(false);
  const [saving, start] = useTransition();
  const choices = type === "mcq" || type === "multi";
  const lessonTopics = topics.filter((x) => x.lesson_id === lesson);

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        start(async () => {
          const { ok } = await saveQuestion(data).catch(() => ({ ok: false }));
          setFailed(!ok);
          if (ok) { toast({ text: tc("saved") }); close(); }
        });
      }}
    >
      {failed && <Notice tone="error">{t("formError")}</Notice>}
      <input type="hidden" name="id" value={question?.id ?? ""} />
      <Field id="f-lesson" label={t("lesson")}><LessonSelect id="f-lesson" name="lesson_id" grades={grades} value={lesson} onChange={(e) => setLesson(e.target.value)} /></Field>
      {lessonTopics.length <= 1 && <input type="hidden" name="topic_id" value={question?.lesson_id === lesson ? (question.topic_id ?? "") : ""} />}
      {lessonTopics.length > 1 && (
        <Field id="f-topic" label={t("topic")}>
          <Select id="f-topic" name="topic_id" key={lesson} defaultValue={question?.topic_id ?? ""}>
            <option value="">{t("anyTopic")}</option>
            {lessonTopics.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
          </Select>
        </Field>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="f-type" label={t("type")}>
          <Select id="f-type" name="type" value={type} onChange={(e) => setType(e.target.value as QuestionType)}>{TYPES.map((x) => <option key={x} value={x}>{t(`types.${x}`)}</option>)}</Select>
        </Field>
        <Field id="f-edition" label={tc("edition")}>
          <Select id="f-edition" name="edition" defaultValue={question?.edition ?? "en"}><option value="en">{tc("editionEn")}</option><option value="ar">{tc("editionAr")}</option></Select>
        </Field>
      </div>
      <Field id="f-style" label={t("style")}>
        <Select id="f-style" name="style_id" defaultValue={question?.style_id ?? ""}><option value="">{t("noStyle")}</option>{styles.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</Select>
      </Field>
      <Field id="f-stem" label={t("stem")}><Textarea id="f-stem" name="stem" dir="auto" required maxLength={3000} defaultValue={question?.stem} /></Field>
      {choices && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-semibold">{t("options")} <span className="font-normal text-pencil">{t(type === "mcq" ? "tickOne" : "tickAll")}</span></legend>
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-1">
              <label className="grid size-11 shrink-0 place-items-center">
                <input key={type} type={type === "mcq" ? "radio" : "checkbox"} name="correct" value={i} defaultChecked={question?.answer.correct?.includes(i)} aria-label={t("isCorrect", { n: i + 1 })} className="size-5" />
              </label>
              <Input name={`option-${i}`} dir="auto" maxLength={1000} defaultValue={question?.options[i]} aria-label={t("option", { n: i + 1 })} placeholder={i > 1 ? tc("optional") : undefined} />
            </div>
          ))}
        </fieldset>
      )}
      {type === "fill" && <Field id="f-accept" label={t("accept")} hint={t("acceptHint")}><Input id="f-accept" name="accept" dir="auto" required defaultValue={question?.answer.accept?.join(" | ")} /></Field>}
      <Field id="f-why" label={t(type === "open" ? "model" : "explanation")} hint={t("explanationHint")}><Textarea id="f-why" name="explanation" dir="auto" maxLength={3000} defaultValue={question?.explanation ?? ""} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="f-diff" label={t("difficulty")}>
          <Select id="f-diff" name="difficulty" defaultValue={question?.difficulty ?? 2}>{[1, 2, 3].map((n) => <option key={n} value={n}>{t(`levels.${n as 1 | 2 | 3}`)}</option>)}</Select>
        </Field>
        <Field id="f-sec" label={t("seconds")}><Input id="f-sec" name="seconds" type="number" inputMode="numeric" min={5} max={1800} defaultValue={question?.seconds ?? 60} /></Field>
      </div>
      <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="practice" defaultChecked={question?.practice ?? true} className="size-5 shrink-0" /><span>{t("inPractice")}</span></label>
      <Button type="submit" disabled={saving} className="self-start">{saving ? tc("loading") : tc("save")}</Button>
    </form>
  );
}
