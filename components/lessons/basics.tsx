"use client";

import { motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import type { Activity, L } from "@/content/lessons/types";
import { QuestionCard } from "@/components/v2/question-card";

export type Of<K extends Activity["kind"]> = Extract<Activity, { kind: K }>;
export type SimProps<K extends Activity["kind"]> = { data: Of<K>; onDone: () => void };
export const useL = () => { const locale = useLocale() as keyof L; return (l: L) => l[locale]; };

const shake = { x: [0, -8, 8, -5, 5, 0] };
export const Reply = ({ tone = "ok", children }: { tone?: "ok" | "bad"; children: React.ReactNode }) => (
  <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`mt-4 text-lg ${tone === "bad" ? "font-semibold text-margin" : ""}`}>{children}</motion.p>
);

/** A choice button that shakes when it was the wrong one. */
export function Choice({ state, onClick, disabled, children }: { state?: "right" | "wrong" | "picked"; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return <motion.button type="button" disabled={disabled} onClick={onClick} data-state={state} animate={state === "wrong" ? shake : { x: 0 }} transition={{ duration: 0.4 }} className="v2-opt">{children}</motion.button>;
}

/** Opens the lesson: a guess with no wrong answer. */
export function Hook({ data, onDone }: SimProps<"hook">) {
  const l = useL();
  const [pick, setPick] = useState<number | null>(null);
  return (
    <div>
      <p className="text-lg">{l(data.body)}</p>
      <p className="mt-5 text-lg font-extrabold">{l(data.ask)}</p>
      <div className="mt-3 grid gap-2.5">
        {data.options.map((o, i) => <Choice key={i} state={pick === i ? "picked" : undefined} onClick={() => { setPick(i); onDone(); }}>{l(o.text)}</Choice>)}
      </div>
      <div aria-live="polite">{pick !== null && <Reply key={pick}>{l(data.options[pick]!.reply)}</Reply>}</div>
    </div>
  );
}

/** One situation at a time, always the same targets. A wrong pick can be corrected at once. */
export function Match({ data, onDone }: SimProps<"match">) {
  const l = useL();
  const t = useTranslations("play");
  const [at, setAt] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const item = data.items[at]!;
  const right = pick === item.target;
  const last = at === data.items.length - 1;
  return (
    <div>
      <p className="text-lg">{l(data.body)}</p>
      <motion.div key={at} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="v2-glass mt-5 p-5">
        <p className="text-sm font-semibold text-accent">{t("item", { n: at + 1, total: data.items.length })}</p>
        <p className="mt-1 text-lg font-semibold">{l(item.text)}</p>
        {item.facts && (
          <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-1">
            {item.facts.map((f) => <div key={f.label.en} className="contents"><dt className="text-pencil">{l(f.label)}</dt><dd className="font-semibold">{l(f.value)}</dd></div>)}
          </dl>
        )}
      </motion.div>
      <div className={`mt-3 grid gap-2.5 ${data.targets.length === 2 ? "grid-cols-2" : "sm:grid-cols-2"}`}>
        {data.targets.map((g) => (
          <Choice key={`${at}-${g.id}`} disabled={right} state={pick === g.id ? (right ? "right" : "wrong") : undefined} onClick={() => { setPick(g.id); if (last && g.id === item.target) onDone(); }}>{l(g.label)}</Choice>
        ))}
      </div>
      <div aria-live="polite">{pick !== null && (right ? <Reply key={at}>{l(item.why)}</Reply> : <Reply key={pick} tone="bad">{t("tryAnother")}</Reply>)}</div>
      {right && !last && <button type="button" className="v2-cta v2-ghost mt-4 w-full" onClick={() => { setAt(at + 1); setPick(null); }}>{t("nextItem")}</button>}
    </div>
  );
}

/** A sentence students often get wrong in the exam. */
export function Trap({ data, onDone }: SimProps<"trap">) {
  const l = useL();
  const t = useTranslations("play");
  const [pick, setPick] = useState<boolean | null>(null);
  return (
    <div>
      <blockquote className="border-s-4 border-margin ps-4 text-xl font-semibold leading-relaxed">{l(data.claim)}</blockquote>
      <div className="mt-5 grid grid-cols-2 gap-2.5">
        {[true, false].map((v) => (
          <Choice key={String(v)} disabled={pick !== null} state={pick === null ? undefined : v === data.truth ? "right" : pick === v ? "wrong" : undefined} onClick={() => { setPick(v); onDone(); }}>{t(v ? "true" : "false")}</Choice>
        ))}
      </div>
      <div aria-live="polite">{pick !== null && <><Reply tone={pick === data.truth ? "ok" : "bad"}>{t(pick === data.truth ? "dodged" : "caught")}</Reply><p className="mt-1 text-lg">{l(data.why)}</p></>}</div>
    </div>
  );
}

/** Quick questions. A missed one comes back at the end; the score counts first tries only. */
export function Quiz({ data, onScore }: { data: Of<"quiz">; onScore: (right: number, total: number) => void }) {
  const t = useTranslations("v2.quiz");
  const total = data.questions.length;
  const [queue, setQueue] = useState(() => data.questions.map((_, i) => i));
  const [turn, setTurn] = useState(0);
  const [score, setScore] = useState(0);
  const next = (right: boolean) => {
    const [first, ...rest] = queue;
    const newScore = score + (right && turn < total ? 1 : 0);
    const left = right ? rest : [...rest, first!];
    setScore(newScore);
    if (left.length === 0) return onScore(newScore, total);
    setQueue(left);
    setTurn(turn + 1);
  };
  return (
    <div>
      <p className="mb-3 font-semibold text-accent" aria-live="polite">{t("left", { n: queue.length })}</p>
      <motion.div key={turn} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}>
        <QuestionCard question={data.questions[queue[0]!]!} nextLabel={t("next")} wrongNote={t("back")} onNext={next} />
      </motion.div>
    </div>
  );
}

/** The whole lesson retold in a few lines, joined by the wire. */
export function Story({ data }: { data: Of<"story"> }) {
  const l = useL();
  return (
    <ol className="wk">
      {data.lines.map((line) => <li key={line.en} className="!block !py-3 text-lg leading-relaxed">{l(line)}</li>)}
    </ol>
  );
}
