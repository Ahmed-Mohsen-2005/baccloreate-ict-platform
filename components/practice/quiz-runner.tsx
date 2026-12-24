"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SaveOutcome } from "@/app/[locale]/s/practice/actions";
import { isBlank, type PaperQuestion, type QuestionResponse } from "@/lib/questions";
import { AnswerInput, Stem } from "./answer-input";

type Answers = Record<string, QuestionResponse | null>;
type Saving = "saved" | "saving" | "offline";
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/**
 * A timed paper that survives a bad connection. Every answer goes to the phone's storage first, then to the
 * server; what did not arrive is sent again until it does. The server alone decides when time is up.
 */
export function QuizRunner({ quizId, owner, title, questions, now, deadlineAt, save, onDone, onWake }: {
  quizId: string; /** keeps answers of brothers and sisters on one phone apart */ owner: string; title: string; questions: PaperQuestion[]; now: string; deadlineAt: string | null;
  save: (quizId: string, answers: Answers, submit: boolean) => Promise<SaveOutcome>; onDone: () => void; /** back from sleep: ask the server for the time again */ onWake?: () => void;
}) {
  const t = useTranslations("quiz.run");
  const store = `quiz:${quizId}:${owner}`;
  const [answers, setAnswers] = useState<Answers>(() => Object.fromEntries(questions.map((q) => [q.id, q.response])));
  const [index, setIndex] = useState(0);
  const [saving, setSaving] = useState<Saving>("saved");
  const [left, setLeft] = useState<number | null>(() => (deadlineAt ? Math.max(0, Math.round((Date.parse(deadlineAt) - Date.parse(now)) / 1000)) : null));
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState<"no" | "yes" | "failed">("no");
  const pending = useRef<Answers>({});
  const busy = useRef(false);
  const finished = useRef(false);
  const heading = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ save, onDone, onWake });
  useEffect(() => { callbacks.current = { save, onDone, onWake }; });

  const finish = useCallback(() => {
    finished.current = true;
    try { localStorage.removeItem(store); } catch { /* private window */ }
    callbacks.current.onDone();
  }, [store]);

  const flush = useCallback(async () => {
    if (busy.current || finished.current || Object.keys(pending.current).length === 0) return;
    busy.current = true;
    const batch = pending.current;
    pending.current = {};
    setSaving("saving");
    const outcome = await callbacks.current.save(quizId, batch, false).catch((): SaveOutcome => "failed");
    busy.current = false;
    if (outcome === "closed") return finish();
    if (outcome === "failed") pending.current = { ...batch, ...pending.current }; // newer answers win
    const rest = Object.keys(pending.current).length > 0;
    setSaving(outcome === "failed" ? "offline" : rest ? "saving" : "saved");
    try {
      if (rest) localStorage.setItem(store, JSON.stringify(pending.current));
      else localStorage.removeItem(store);
    } catch { /* private window */ }
  }, [quizId, store, finish]);

  // Answers that never reached the server before the page was closed.
  useEffect(() => {
    let kept: Answers = {};
    try { kept = JSON.parse(localStorage.getItem(store) ?? "{}") as Answers; } catch { /* unreadable: the server copy stands */ }
    const mine = Object.fromEntries(Object.entries(kept).filter(([id]) => questions.some((q) => q.id === id)));
    if (Object.keys(mine).length === 0) return;
    pending.current = { ...mine, ...pending.current };
    queueMicrotask(() => { setAnswers((a) => ({ ...a, ...mine })); void flush(); });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the paper opens
  }, []);

  useEffect(() => {
    const timer = setInterval(() => void flush(), 2000);
    const now = () => void flush();
    const hide = () => { if (document.visibilityState === "hidden") now(); else callbacks.current.onWake?.(); };
    window.addEventListener("online", now);
    document.addEventListener("visibilitychange", hide);
    return () => { clearInterval(timer); window.removeEventListener("online", now); document.removeEventListener("visibilitychange", hide); };
  }, [flush]);

  const answersRef = useRef(answers);
  useEffect(() => { answersRef.current = answers; }, [answers]);

  const submit = useCallback(async () => {
    if (finished.current) return;
    setConfirming(false);
    setSubmitting("yes");
    // Everything goes along, so one good request is enough even after a long time offline.
    const outcome = await callbacks.current.save(quizId, answersRef.current, true).catch((): SaveOutcome => "failed");
    if (outcome === "failed") return setSubmitting("failed");
    finish();
  }, [quizId, finish]);

  useEffect(() => {
    if (!deadlineAt) return;
    // Measured against this device's steady clock, so changing the phone's time changes nothing.
    const total = (Date.parse(deadlineAt) - Date.parse(now)) / 1000;
    const from = performance.now();
    let sent = false;
    const timer = setInterval(() => {
      const rest = Math.max(0, Math.ceil(total - (performance.now() - from) / 1000));
      setLeft(rest);
      if (rest === 0 && !sent) { sent = true; void submit(); }
    }, 500);
    return () => clearInterval(timer);
  }, [deadlineAt, now, submit]);

  const go = (i: number) => { setIndex(i); requestAnimationFrame(() => { heading.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }); document.querySelector(`[data-n="${i}"]`)?.scrollIntoView({ block: "nearest", inline: "center" }); }); };
  const answer = (id: string, r: QuestionResponse | null) => {
    setAnswers((a) => ({ ...a, [id]: r }));
    pending.current = { ...pending.current, [id]: r };
    setSaving((s) => (s === "offline" ? s : "saving"));
    try { localStorage.setItem(store, JSON.stringify(pending.current)); } catch { /* private window */ }
  };
  const blank = useMemo(() => questions.filter((q) => isBlank(answers[q.id])).length, [questions, answers]);
  const question = questions[index]!;
  const last = index === questions.length - 1;
  const minute = left === null ? null : left <= 60 ? 1 : left <= 300 ? 5 : null;

  return (
    <div data-solving className="mx-auto max-w-2xl">
      <h1 className="text-lg font-extrabold"><bdi>{title}</bdi></h1>
      <div className="sticky top-0 z-10 -mx-5 mb-6 flex min-h-14 items-center justify-between gap-4 border-b border-ink/10 bg-paper px-5 py-2 md:mx-0 md:px-0">
        <p className={saving === "offline" ? "font-semibold text-margin" : "text-pencil"} role="status">{t(saving)}</p>
        {left !== null && <p dir="ltr" className={`font-display text-2xl font-extrabold tabular-nums ${left <= 60 ? "text-margin" : ""}`}><span className="sr-only">{t("timeLeft")} </span>{clock(left)}</p>}
        <span className="sr-only" aria-live="assertive">{minute ? t("minutesLeft", { count: minute }) : ""}</span>
      </div>

      <nav aria-label={t("jump")} className="-mx-5 mb-6 flex gap-2 overflow-x-auto px-5 py-2 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-1">
        {questions.map((q, i) => {
          const full = !isBlank(answers[q.id]);
          return (
            <button key={q.id} type="button" onClick={() => go(i)} aria-current={i === index ? "step" : undefined} aria-label={t(full ? "numberDone" : "numberBlank", { n: i + 1 })}
              data-n={i} className={`grid size-11 shrink-0 place-items-center rounded-xl border-2 font-semibold tabular-nums ${full ? "border-accent bg-accent/20" : "border-ink/20"} ${i === index ? "outline-3 outline-offset-2 outline-ink" : ""}`}>{i + 1}</button>
          );
        })}
      </nav>

      <div ref={heading} tabIndex={-1} className="mb-6 outline-none">
        <p className="mb-2 text-pencil">{t("question", { n: index + 1, total: questions.length, points: question.points })}</p>
        <Stem question={question} />
      </div>
      <AnswerInput key={question.id} name={question.id} question={question} value={answers[question.id] ?? null} onChange={(r) => answer(question.id, r)} />

      {submitting === "failed" && <p role="alert" className="mt-6 font-semibold text-margin">{t("submitFailed")}</p>}
      <div className="mt-8 grid grid-cols-2 gap-3">
        <button type="button" disabled={index === 0} onClick={() => go(index - 1)} className="v2-cta v2-ghost">{t("previous")}</button>
        {last
          ? <button type="button" disabled={submitting === "yes"} onClick={() => setConfirming(true)} className="v2-cta">{t(submitting === "yes" ? "submitting" : "submit")}</button>
          : <button type="button" onClick={() => go(index + 1)} className="v2-cta">{t("next")}</button>}
      </div>
      {!last && blank === 0 && <button type="button" onClick={() => setConfirming(true)} className="mt-4 min-h-11 w-full font-semibold underline underline-offset-4">{t("submit")}</button>}

      <Dialog.Root open={confirming} onOpenChange={setConfirming}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
          <Dialog.Content className="v2-sheet domain-cipher">
            <Dialog.Title className="text-xl font-extrabold">{t("confirmTitle")}</Dialog.Title>
            <Dialog.Description className="mt-2 text-lg">{t(blank ? "confirmBlank" : "confirmFull", { count: blank })}</Dialog.Description>
            <div className="mt-6 grid gap-3">
              <button type="button" onClick={() => void submit()} className="v2-cta w-full">{t("submitNow")}</button>
              <button type="button" onClick={() => { setConfirming(false); const i = questions.findIndex((q) => isBlank(answers[q.id])); if (i >= 0) go(i); }} className="v2-cta v2-ghost w-full">{t(blank ? "goBlank" : "keepWorking")}</button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
