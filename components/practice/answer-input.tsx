"use client";

import { useTranslations } from "next-intl";
import { Input, Textarea } from "@/components/ui";
import type { AnswerKey, QuestionFace, QuestionResponse } from "@/lib/questions";

const picksOf = (r: QuestionResponse | null | undefined) => (r && "pick" in r ? r.pick : []);
export const textOf = (r: QuestionResponse | null | undefined) => (r && "text" in r ? r.text : "");

function Mark({ right }: { right: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="mt-0.5 size-6 shrink-0" fill="none" stroke={right ? "var(--accent)" : "var(--margin)"} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={right ? "M5 13l4.500 4.500L19 7" : "M6 6l12 12M18 6L6 18"} />
    </svg>
  );
}

/** The one place a question is answered, in practice and in a quiz. With `answer` it turns into a corrected question. */
export function AnswerInput({ question, value, onChange, answer, right, reveal = false, name = "answer" }: {
  question: QuestionFace; value: QuestionResponse | null; onChange?: (v: QuestionResponse | null) => void; answer?: AnswerKey; right?: boolean | null; /** `value` is the key itself, not something the student wrote */ reveal?: boolean; name?: string;
}) {
  const t = useTranslations("practice");
  const picks = picksOf(value);
  const locked = answer !== undefined || !onChange;

  if (question.type === "mcq" || question.type === "multi") {
    const many = question.type === "multi";
    return (
      <fieldset dir={question.dir} disabled={locked}>
        <legend className="mb-3 text-pencil" dir="auto">{t(many ? "pickAll" : "pickOne")}</legend>
        <div className="flex flex-col gap-2.5">
          {question.options.map((o) => {
            const picked = picks.includes(o.i);
            const correct = answer?.correct?.includes(o.i) ?? false;
            const state = answer ? (correct ? "right" : picked ? "wrong" : undefined) : picked ? "picked" : undefined;
            return (
              <label key={o.i} data-state={state} className={`v2-opt flex items-start gap-3 ${locked ? "" : "cursor-pointer"}`}>
                <input
                  type={many ? "checkbox" : "radio"} name={name} checked={picked} className="mt-1.5 size-5 shrink-0 accent-(--accent)"
                  onChange={() => onChange?.({ pick: many ? (picked ? picks.filter((p) => p !== o.i) : [...picks, o.i]) : [o.i] })}
                />
                <span className="min-w-0 flex-1 text-start">
                  {o.text}
                  {answer && (picked || correct) && <span className="block text-sm font-normal" dir="auto">{t(reveal ? "theRight" : picked && correct ? "yourRight" : picked ? "yourWrong" : "theRight")}</span>}
                </span>
                {answer && (picked || correct) && <Mark right={correct} />}
              </label>
            );
          })}
        </div>
      </fieldset>
    );
  }

  const open = question.type === "open";
  const change = (text: string) => onChange?.(text ? { text } : null);
  if (locked)
    return (
      <div className="flex flex-col gap-2.5">
        <p data-state={right ? "right" : right === false ? "wrong" : undefined} className="v2-opt flex items-start gap-3">
          <span className="min-w-0 flex-1"><span className="block text-sm font-normal text-pencil">{t(reveal ? "theRight" : "yourAnswer")}</span><span dir="auto" className="block whitespace-pre-line text-start">{textOf(value) || t("leftBlank")}</span></span>
          {typeof right === "boolean" && !open && <Mark right={right} />}
        </p>
        {!right && answer?.accept && <p data-state="right" className="v2-opt"><span className="block text-sm font-normal text-pencil">{t("theRight")}</span><bdi>{answer.accept[0]}</bdi></p>}
      </div>
    );
  return (
    <label className="block">
      <span className="mb-2 block text-pencil">{t(open ? "writeOpen" : "writeShort")}</span>
      {open
        ? <Textarea dir="auto" value={textOf(value)} maxLength={3000} onChange={(e) => change(e.target.value)} className="min-h-40 text-lg" />
        : <Input dir="auto" value={textOf(value)} maxLength={200} autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="done" onChange={(e) => change(e.target.value)} className="min-h-14 text-lg" />}
    </label>
  );
}

export function Stem({ question, as: Tag = "h2" }: { question: QuestionFace; as?: "h2" | "p" }) {
  return <Tag dir={question.dir} lang={question.dir === "rtl" ? "ar" : "en"} className="whitespace-pre-line text-start font-sans text-xl font-semibold leading-relaxed text-pretty">{question.stem}</Tag>;
}
