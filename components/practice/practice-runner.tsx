"use client";

import { motion } from "motion/react";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import { Notice } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { isBlank, type Checked, type QuestionFace, type QuestionResponse } from "@/lib/questions";
import { AnswerInput, Stem } from "./answer-input";
import { Wire } from "./wire";

/**
 * One question at a time: answer, see why, move on. A wrong answer is not the end of the question,
 * it is what fills the mistakes notebook.
 */
export function PracticeRunner({ questions, title, check, guess, backHref, notebookHref, again }: {
  questions: QuestionFace[]; title: string; check: (id: string, r: QuestionResponse) => Promise<Checked | null>; guess: (id: string) => Promise<boolean>;
  backHref: string; notebookHref: string; again?: () => void;
}) {
  const t = useTranslations("practice");
  const format = useFormatter();
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState<QuestionResponse | null>(null);
  const [checked, setChecked] = useState<Checked | null>(null);
  const [marks, setMarks] = useState<(boolean | null)[]>([]);
  const [failed, setFailed] = useState(false);
  const [guessed, setGuessed] = useState(false);
  const [pending, start] = useTransition();
  const top = useRef<HTMLDivElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const question = questions[index];
  const wrong = marks.filter((m) => m === false).length;

  useEffect(() => { if (index > 0) top.current?.focus(); }, [index]);
  useEffect(() => { if (checked) feedback.current?.focus({ preventScroll: true }); if (checked) feedback.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [checked]);

  if (!question)
    return (
      <div ref={top} tabIndex={-1} className="mx-auto flex max-w-2xl flex-col gap-6 pt-4 outline-none">
        <Wire total={questions.length} marks={marks} label={t("position", { n: questions.length, total: questions.length })} />
        <h1 className="text-3xl font-extrabold sm:text-4xl">{t("doneTitle", { right: marks.length - wrong, total: marks.length })}</h1>
        <p className="text-lg">{t(wrong ? "doneWrong" : "doneRight", { count: wrong })}</p>
        <div className="flex flex-wrap gap-3">
          {again && <button type="button" onClick={again} className="v2-cta">{t("again")}</button>}
          {wrong > 0 && <Link href={notebookHref} className="v2-cta v2-ghost">{t("openNotebook")}</Link>}
          <Link href={backHref} className="v2-cta v2-ghost">{t("finish")}</Link>
        </div>
      </div>
    );

  const submit = () => {
    if (isBlank(value) || !value) return;
    start(async () => {
      const res = await check(question.id, value).catch(() => null);
      setFailed(!res);
      if (!res) return;
      setChecked(res);
      setMarks((m) => [...m, res.right]);
    });
  };
  const next = () => { setIndex((i) => i + 1); setValue(null); setChecked(null); setGuessed(false); };

  return (
    <div data-solving className="mx-auto max-w-2xl">
      <div className="mb-6 flex items-center justify-between gap-4">
        <Link href={backHref} className="inline-flex min-h-11 items-center underline underline-offset-4">{t("leave")}</Link>
        <p className="text-pencil"><span className="sr-only">{title}: </span>{t("position", { n: index + 1, total: questions.length })}</p>
      </div>
      <Wire total={questions.length} marks={marks} label={t("position", { n: index + 1, total: questions.length })} />
      <form key={question.id} onSubmit={(e) => { e.preventDefault(); if (!checked) submit(); }} className="mt-8">
        <div ref={top} tabIndex={-1} className="mb-6 outline-none"><Stem question={question} /></div>
        <AnswerInput question={question} value={value} onChange={checked ? undefined : setValue} answer={checked?.answer} right={checked?.right} />
        {failed && <div className="mt-4"><Notice tone="error">{t("checkFailed")}</Notice></div>}
        {!checked && <button type="submit" disabled={isBlank(value) || pending} className="v2-cta mt-6 w-full">{t(pending ? "checking" : "check")}</button>}
        <div ref={feedback} tabIndex={-1} className="scroll-mb-8 outline-none">
          {checked && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-6 flex flex-col gap-4">
              <p className={`font-display text-2xl font-extrabold ${checked.right ? "text-accent" : "text-margin"}`}>{t(checked.right ? "right" : "wrong")}</p>
              {checked.explanation && <p dir={question.dir} className="unit-rule whitespace-pre-line ps-4 text-start text-lg">{checked.explanation}</p>}
              {!checked.right && checked.dueOn && <p className="text-pencil">{t("returns", { day: format.dateTime(new Date(`${checked.dueOn}T12:00:00Z`), { weekday: "long", timeZone: "Africa/Cairo" }) })}</p>}
              {checked.right && (guessed
                ? <p className="text-pencil">{t("guessSaved")}</p>
                : <button type="button" className="min-h-11 self-start underline underline-offset-4" onClick={() => start(async () => { if (await guess(question.id).catch(() => false)) setGuessed(true); else setFailed(true); })}>{t("guessed")}</button>)}
              <button type="button" onClick={next} className="v2-cta w-full">{t(index + 1 === questions.length ? "seeResult" : "nextQuestion")}</button>
            </motion.div>
          )}
        </div>
      </form>
    </div>
  );
}
