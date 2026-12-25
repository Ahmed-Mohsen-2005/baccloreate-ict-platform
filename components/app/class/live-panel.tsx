"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Button, Input, Textarea } from "@/components/ui";
import type { LiveKind } from "@/lib/db/types";
import { useToast } from "../toast";
import type { BankQuestion, ClassActions, ClassData, LiveInput, LiveRound } from "./types";

const REFRESH_MS = 5000;
const KINDS: LiveKind[] = ["pulse", "question", "exit"];

/**
 * Asks the whole class something and shows what came back. The shared screen never shows a name, and while a
 * question is open it shows only how many answered, so nobody copies the crowd.
 */
export function LivePanel({ data, lessonId, actions }: { data: ClassData; lessonId: string | null; actions?: ClassActions["live"] }) {
  const t = useTranslations("live");
  const toast = useToast();
  const [rounds, setRounds] = useState<LiveRound[]>([]);
  const [asking, setAsking] = useState<LiveKind | null>(null);
  const [pending, start] = useTransition();
  const sample = useRef(0);
  const current = rounds[0];
  const open = Boolean(current?.open);

  const refresh = useCallback(async () => {
    const fresh = await actions?.state(data.id).catch(() => null);
    if (fresh) setRounds(fresh); // on failure keep what is on screen
  }, [actions, data.id]);

  useEffect(() => {
    if (!actions) return;
    const first = setTimeout(refresh, 0);
    const timer = open ? setInterval(() => { if (!document.hidden) void refresh(); }, REFRESH_MS) : undefined;
    return () => { clearTimeout(first); clearInterval(timer); };
  }, [actions, open, refresh]);

  // The prototype has no students, so sample answers arrive one by one.
  useEffect(() => {
    if (actions || !open) return;
    const timer = setInterval(() => setRounds((all) => {
      const r = all[0]!;
      const student = data.students[r.answers.length];
      if (!student) return all;
      const choice = r.kind === "exit" ? null : [0, 0, 1, 0, 2, 1][r.answers.length % 6]! % (r.kind === "pulse" ? 3 : r.options.length);
      return [{ ...r, answers: [...r.answers, { name: student.name, choice, text: r.kind === "exit" ? t("sampleExit") : null }] }, ...all.slice(1)];
    }), 500);
    return () => clearInterval(timer);
  }, [actions, open, data.students, t]);

  const ask = (input: LiveInput) => start(async () => {
    if (!actions) {
      sample.current += 1;
      const id = `sample-${sample.current}`;
      setRounds((all) => [{ id, open: true, answers: [], ...input }, ...all.map((r) => ({ ...r, open: false }))]);
      return setAsking(null);
    }
    const { ok } = await actions.start(data.id, input).catch(() => ({ ok: false }));
    if (!ok) return toast({ text: t("notStarted"), tone: "error" });
    setAsking(null);
    await refresh();
  });
  const close = () => start(async () => {
    const { ok } = actions ? await actions.close(current!.id).catch(() => ({ ok: false })) : { ok: true };
    if (!ok) return toast({ text: t("notClosed"), tone: "error" });
    if (actions) await refresh();
    else setRounds((all) => all.map((r) => ({ ...r, open: false })));
  });

  return (
    <section aria-labelledby="live-title" className="v2-glass p-5">
      <h2 id="live-title" className="text-lg font-extrabold">{t("title")}</h2>
      {!open && (
        <>
          <p className="mt-1 text-pencil">{t("hint")}</p>
          <div role="group" aria-label={t("kinds")} className="mt-3 flex flex-col gap-2">
            {KINDS.map((k) => (
              <button key={k} type="button" aria-pressed={asking === k} disabled={pending} onClick={() => (k === "pulse" ? ask({ kind: k, prompt: null, options: [], answer: null }) : setAsking(asking === k ? null : k))} className="v2-opt">
                {t(`kind.${k}`)}
                <span className="block text-sm font-normal text-pencil">{t(`about.${k}`)}</span>
              </button>
            ))}
          </div>
          {asking && asking !== "pulse" && <AskForm key={asking} kind={asking} pending={pending} onAsk={ask} loadBank={actions && lessonId ? () => actions.bank(lessonId) : undefined} />}
        </>
      )}

      {current && (
        <div className={open ? "mt-3" : "mt-6 border-t border-ink/10 pt-5"}>
          <Results round={current} />
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {open && <Button type="button" disabled={pending} onClick={close}>{t(current.kind === "exit" ? "closeExit" : "close")}</Button>}
            <Dialog.Root>
              <Dialog.Trigger asChild><Button type="button" variant="secondary">{t("showBig")}</Button></Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Content aria-describedby={undefined} className="domain-cipher fixed inset-0 z-50 flex flex-col items-center justify-center gap-[3vmin] overflow-auto bg-paper p-[4vmin] text-ink">
                  <Dialog.Title dir="auto" className="max-w-[24ch] text-balance text-center text-[max(1.5rem,6vmin)] font-extrabold leading-tight">{current.prompt ?? t("pulsePrompt")}</Dialog.Title>
                  <div className="w-full max-w-[min(60rem,90vw)] text-[max(1.125rem,3.4vmin)]"><Results round={current} big /></div>
                  <div className="flex flex-wrap justify-center gap-3">
                    {open && <Button type="button" disabled={pending} onClick={close}>{t(current.kind === "exit" ? "closeExit" : "close")}</Button>}
                    <Dialog.Close className="min-h-12 px-4 font-semibold underline underline-offset-4">{t("closeBig")}</Dialog.Close>
                  </div>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          </div>
          <Names round={current} />
        </div>
      )}
      {rounds.length > 1 && (
        <details className="mt-4 border-t border-ink/10 pt-2">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">{t("earlier", { count: rounds.length - 1 })}</summary>
          <ol className="flex flex-col gap-6 pt-2">
            {rounds.slice(1).map((r) => <li key={r.id}><Results round={r} /><Names round={r} /></li>)}
          </ol>
        </details>
      )}
    </section>
  );
}

/** Counts only. While the round is open: just how many answered. */
function Results({ round, big = false }: { round: LiveRound; big?: boolean }) {
  const t = useTranslations("live");
  const labels = round.kind === "pulse" ? (["clear", "half", "lost"] as const).map((k) => t(`pulse.${k}`)) : round.options;
  const total = round.answers.length;
  return (
    <div>
      {!big && <p dir="auto" className="whitespace-pre-line text-start font-semibold">{round.prompt ?? t("pulsePrompt")}</p>}
      <p aria-live="polite" className={`text-pencil ${big ? "mb-[2vmin] text-center" : ""}`}>{t("answered", { count: total })}</p>
      {round.kind !== "exit" && (
        <ol className="mt-2 flex flex-col gap-[0.5em]">
          {labels.map((label, i) => {
            const count = round.answers.filter((a) => a.choice === i).length;
            const right = !round.open && round.answer === i;
            return (
              <li key={i} className={`relative isolate overflow-hidden rounded-2xl border-[1.5px] px-4 py-[0.6em] ${right ? "border-accent" : "border-ink/12"}`}>
                {!round.open && <span aria-hidden className={`absolute inset-y-0 start-0 -z-10 transition-[width] duration-700 motion-reduce:transition-none ${right ? "bg-accent/30" : "bg-ink/10"}`} style={{ width: `${total ? (count / total) * 100 : 0}%` }} />}
                <span className="flex items-baseline justify-between gap-4">
                  <span className="min-w-0"><bdi className="font-semibold">{label}</bdi>{right && <span className="ms-2 whitespace-nowrap text-[0.85em] font-semibold text-accent">{t("right")}</span>}</span>
                  {!round.open && <span className="font-display font-extrabold tabular-nums">{count}</span>}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

/** For the teacher's own eyes, so it stays closed until asked for. */
function Names({ round }: { round: LiveRound }) {
  const t = useTranslations("live");
  if (round.answers.length === 0) return null;
  const labels = round.kind === "pulse" ? (["clear", "half", "lost"] as const).map((k) => t(`pulse.${k}`)) : round.options;
  return (
    <details className="mt-2">
      <summary className="min-h-11 cursor-pointer py-2 font-semibold">{t(round.kind === "exit" ? "readAnswers" : "names")}</summary>
      <ul className="divide-y divide-ink/8">
        {round.answers.map((a, i) => (
          <li key={i} className={round.kind === "exit" ? "py-3" : "flex justify-between gap-4 py-2"}>
            <span className={round.kind === "exit" ? "text-sm text-pencil" : ""}>{a.name}</span>
            <bdi dir="auto" className={`font-semibold ${round.kind === "exit" ? "block whitespace-pre-line text-start" : "text-end"}`}>{a.text ?? labels[a.choice ?? -1]}</bdi>
          </li>
        ))}
      </ul>
    </details>
  );
}

function AskForm({ kind, pending, onAsk, loadBank }: { kind: "question" | "exit"; pending: boolean; onAsk: (input: LiveInput) => void; loadBank?: () => Promise<BankQuestion[] | null> }) {
  const t = useTranslations("live");
  const [prompt, setPrompt] = useState(kind === "exit" ? t("exitDefault") : "");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [right, setRight] = useState<number | null>(null);
  const [bank, setBank] = useState<BankQuestion[] | null | undefined>();
  const [problem, setProblem] = useState(false);

  const submit = () => {
    const kept = options.map((text, i) => ({ text: text.trim(), i })).filter((o) => o.text);
    if (!prompt.trim() || (kind === "question" && kept.length < 2)) return setProblem(true);
    const answer = kept.findIndex((o) => o.i === right);
    onAsk({ kind, prompt: prompt.trim(), options: kind === "question" ? kept.map((o) => o.text) : [], answer: kind === "question" && answer >= 0 ? answer : null });
  };
  const use = (q: BankQuestion) => {
    setPrompt(q.stem);
    setOptions([...q.options, "", "", "", ""].slice(0, Math.max(4, q.options.length)));
    setRight(q.right);
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="mt-4 flex flex-col gap-4">
      {kind === "question" && loadBank && (
        <details onToggle={(e) => { if (e.currentTarget.open && !bank) void loadBank().catch(() => null).then(setBank); }}>
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">{t("fromBank")}</summary>
          {bank === undefined && <p className="text-pencil">{t("loading")}</p>}
          {bank === null && <p role="alert" className="text-margin">{t("bankFailed")}</p>}
          {bank?.length === 0 && <p className="text-pencil">{t("bankEmpty")}</p>}
          <ul className="max-h-72 divide-y divide-ink/8 overflow-y-auto">
            {bank?.map((q) => <li key={q.id}><button type="button" dir="auto" onClick={() => use(q)} className="min-h-12 w-full py-2.5 text-start hover:text-accent">{q.stem}</button></li>)}
          </ul>
        </details>
      )}
      <label className="font-semibold">{t("prompt")}<Textarea dir="auto" maxLength={500} value={prompt} onChange={(e) => setPrompt(e.target.value)} className="mt-1 min-h-20! font-normal" /></label>
      {kind === "question" && (
        <fieldset>
          <legend className="font-semibold">{t("options")}</legend>
          <p className="mb-2 text-sm text-pencil">{t("optionsHint")}</p>
          <ul className="flex flex-col gap-2">
            {options.map((o, i) => (
              <li key={i} className="flex items-center gap-1">
                <label className="grid size-11 shrink-0 cursor-pointer place-items-center"><span className="sr-only">{t("markRight", { n: i + 1 })}</span>
                  <input type="radio" name="right" checked={right === i} onChange={() => setRight(i)} className="size-5 accent-accent" />
                </label>
                <Input dir="auto" aria-label={t("option", { n: i + 1 })} maxLength={200} value={o} onChange={(e) => setOptions((all) => all.map((x, j) => (j === i ? e.target.value : x)))} />
              </li>
            ))}
          </ul>
        </fieldset>
      )}
      {problem && <p role="alert" className="font-semibold text-margin">{t(kind === "exit" ? "needPrompt" : "needOptions")}</p>}
      <Button type="submit" disabled={pending}>{t("ask")}</Button>
    </form>
  );
}
