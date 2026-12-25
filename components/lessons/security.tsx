"use client";

import { LayoutGroup, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { Zone } from "@/content/lessons/types";
import { Choice, Reply, useL, type SimProps } from "./basics";

const Shield = ({ className = "size-7" }: { className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden><path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" /></svg>;

/** Write the rules, run the traffic, see what each rule let through. */
export function Firewall({ data, onDone }: SimProps<"firewall">) {
  const l = useL();
  const t = useTranslations("play.firewall");
  const [rules, setRules] = useState<(boolean | null)[]>(() => data.rules.map(() => null));
  const [ran, setRan] = useState(false);
  const ready = rules.every((r) => r !== null);
  const good = data.rules.every((r, i) => r.allow === rules[i]);
  return (
    <div>
      <p className="text-lg">{l(data.body)}</p>
      <ul className="mt-5 grid gap-3">
        {data.rules.map((r, i) => {
          const allow = rules[i];
          const ok = allow === r.allow;
          return (
            <li key={i} className="v2-glass p-4">
              <p className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 font-semibold">
                <span>{l(r.from)}</span>
                <span className={allow === null ? "text-pencil" : allow ? "text-accent" : "text-margin"}><Shield /></span>
                <span className="text-end">{l(r.to)}</span>
              </p>
              <span className="relative mt-3 block h-3" aria-hidden>
                <span className="absolute inset-x-0 top-1 h-1 rounded-full bg-ink/12" />
                {ran && (
                  <motion.span className={`absolute top-0 size-3 rounded-full ${allow ? "bg-accent" : "bg-margin"}`} initial={{ insetInlineStart: "0%" }} animate={{ insetInlineStart: allow ? "calc(100% - 0.75rem)" : "calc(50% - 1.5rem)" }} transition={{ delay: i * 0.35, duration: 0.8, ease: allow ? "easeInOut" : "easeOut" }} />
                )}
              </span>
              <div role="group" aria-label={t("rule", { from: l(r.from), to: l(r.to) })} className="mt-3 grid grid-cols-2 gap-2">
                {[true, false].map((v) => <button key={String(v)} type="button" aria-pressed={allow === v} disabled={ran && good} onClick={() => { setRan(false); setRules(rules.map((x, j) => (j === i ? v : x))); }} className="v2-opt text-center!">{t(v ? "allow" : "deny")}</button>)}
              </div>
              <div aria-live="polite">{ran && <p className={`mt-3 ${ok ? "" : "font-semibold text-margin"}`}>{l(ok ? r.right : r.wrong)}</p>}</div>
            </li>
          );
        })}
      </ul>
      {!(ran && good) && <button type="button" disabled={!ready || ran} className="v2-cta mt-4 w-full" onClick={() => { setRan(true); if (good) onDone(); }}>{t(!ready ? "fill" : ran ? "fix" : "run")}</button>}
    </div>
  );
}

/** Two areas and three servers. The attack always lands on the web server; the placement decides how far it goes. */
export function Zones({ data, onDone }: SimProps<"zones">) {
  const l = useL();
  const t = useTranslations("play.zones");
  const [place, setPlace] = useState<Record<string, Zone>>(() => Object.fromEntries(data.servers.map((s) => [s.id, "internal"])));
  const [attacked, setAttacked] = useState(false);
  // Attackers reach whatever faces the internet, wherever it was put.
  const exposed = new Set(data.servers.filter((s) => s.zone === "dmz").map((s) => place[s.id]));
  const mistakes = data.servers.filter((s) => place[s.id] !== s.zone);
  const move = (id: string) => { setAttacked(false); setPlace({ ...place, [id]: place[id] === "dmz" ? "internal" : "dmz" }); };
  return (
    <div>
      <p className="text-lg">{l(data.body)}</p>
      <LayoutGroup>
        <div className="mt-5 grid gap-2">
          <p className="rounded-full bg-ink/8 py-2 text-center font-semibold">{t("internet")}</p>
          {(["dmz", "internal"] as const).map((zone) => {
            const broken = attacked && exposed.has(zone);
            return (
              <div key={zone} className="grid gap-2">
                <p className="flex items-center justify-center gap-2 text-sm text-pencil"><Shield className="size-5" />{t("firewall")}</p>
                <section aria-label={t(zone)} className={`min-h-28 rounded-3xl border-2 p-4 transition-colors duration-500 ${broken ? "border-margin bg-margin/12" : attacked ? "border-accent bg-accent/12" : zone === "dmz" ? "border-dashed border-ink/30" : "border-ink/30"}`}>
                  <h3 className="font-extrabold">{t(zone)} {attacked && <span className={broken ? "text-margin" : "text-accent"}>{t(broken ? "breached" : "safe")}</span>}</h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {data.servers.filter((s) => place[s.id] === zone).map((s) => (
                      <motion.button key={s.id} layoutId={s.id} type="button" disabled={attacked && mistakes.length === 0} onClick={() => move(s.id)} className={`min-h-12 rounded-2xl border-2 bg-surface px-4 font-semibold ${broken ? "border-margin" : "border-ink/20"}`}>
                        {l(s.label)}<span className="sr-only"> {t("moveTo", { zone: t(zone === "dmz" ? "internal" : "dmz") })}</span>
                      </motion.button>
                    ))}
                  </div>
                </section>
              </div>
            );
          })}
        </div>
      </LayoutGroup>
      <div aria-live="polite">{attacked && (mistakes[0] ? <Reply tone="bad">{l(mistakes[0].wrong)}</Reply> : <Reply>{l(data.safe)}</Reply>)}</div>
      {!attacked && <button type="button" className="v2-cta mt-4 w-full" onClick={() => { setAttacked(true); if (mistakes.length === 0) onDone(); }}>{t("attack")}</button>}
    </div>
  );
}

/** The order in which computers fall ill, so the spread looks the same every time. */
const ORDER = [5, 6, 9, 2, 10, 4, 7, 1, 8, 11, 0, 3];

/** The student leads the response. Wrong decisions infect more computers; the six stages light up in order. */
export function Incident({ data, onDone }: SimProps<"incident">) {
  const l = useL();
  const t = useTranslations("play.incident");
  const tp = useTranslations("play");
  const [at, setAt] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [infected, setInfected] = useState(3);
  const step = data.steps[at]!;
  const right = pick === step.answer;
  const passed = at + (right ? 1 : 0);
  const last = at === data.steps.length - 1;
  const choose = (i: number) => {
    setPick(i);
    if (step.options[i]!.spreads) setInfected((n) => Math.min(ORDER.length, n + 2));
    if (last && i === step.answer) onDone();
  };
  const look = (i: number) => (ORDER.indexOf(i) >= infected || passed >= 3 ? "ok" : passed === 2 ? "clean" : passed === 1 ? "isolated" : "infected");
  return (
    <div>
      <p className="text-lg">{l(data.body)}</p>
      <ol className="mt-5 grid grid-cols-3 gap-2 text-sm sm:grid-cols-6">
        {data.stages.map((s, i) => {
          const done = i < data.done + passed;
          const now = i === data.done + passed;
          // The name of the stage being decided stays hidden: naming it is the point of the question.
          return <li key={s.en} aria-current={now ? "step" : undefined} className={`grid min-h-14 place-items-center rounded-2xl border-2 p-1.5 text-center font-semibold leading-tight ${done ? "border-accent bg-accent/18" : now ? "border-dashed border-accent" : "border-ink/12 text-pencil"}`}>{done ? l(s) : <>{i + 1}<span className="sr-only"> {t("hidden")}</span></>}</li>;
        })}
      </ol>
      <div className="mt-4 grid grid-cols-6 gap-2" role="img" aria-label={passed >= 3 ? t("allWork") : t(passed === 2 ? "cleaned" : passed === 1 ? "contained" : "infected", { n: infected })}>
        {ORDER.map((_, i) => {
          const state = look(i);
          return (
            <motion.svg key={i} viewBox="0 0 24 24" className={`w-full ${state === "infected" ? "text-margin" : state === "ok" ? "text-accent" : "text-pencil"}`} animate={state === "infected" ? { scale: [1, 1.12, 1] } : { scale: 1 }} transition={{ duration: 0.5 }} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={state === "isolated" ? "2.5 3" : undefined}>
              <path d="M3 5h18v11H3zM9 20h6M12 16v4" />
              {state === "infected" || state === "isolated" ? <path strokeDasharray="none" d="M9.500 8l5 5M14.500 8l-5 5" /> : state === "ok" ? <path d="M9 10.500l2 2 4-4" /> : null}
            </motion.svg>
          );
        })}
      </div>
      <p className="mt-2 text-center font-semibold" aria-live="polite">{passed >= 3 ? t("allWork") : t(passed === 2 ? "cleaned" : passed === 1 ? "contained" : "infected", { n: infected })}</p>
      <p className="mt-5 text-lg font-extrabold">{l(step.ask)}</p>
      <div className="mt-3 grid gap-2.5">
        {step.options.map((o, i) => <Choice key={`${at}-${i}`} disabled={right} state={pick === i ? (right ? "right" : "wrong") : undefined} onClick={() => choose(i)}>{l(o.text)}</Choice>)}
      </div>
      <div aria-live="polite">{pick !== null && <Reply key={`${at}-${pick}`} tone={right ? "ok" : "bad"}>{l(step.options[pick]!.reply)}</Reply>}</div>
      {right && !last && <button type="button" className="v2-cta v2-ghost mt-4 w-full" onClick={() => { setAt(at + 1); setPick(null); }}>{tp("nextItem")}</button>}
    </div>
  );
}

/** Tap risks from largest to smallest; each right tap lands on the impact × likelihood grid. */
export function Risk({ data, onDone }: SimProps<"risk">) {
  const l = useL();
  const t = useTranslations("play.risk");
  const [order, setOrder] = useState<number[]>([]);
  const [wrong, setWrong] = useState<number | null>(null);
  const size = (i: number) => data.risks[i]!.impact * data.risks[i]!.likelihood;
  const left = data.risks.map((_, i) => i).filter((i) => !order.includes(i));
  const complete = left.length === 0;
  const tap = (i: number) => {
    if (left.some((j) => size(j) > size(i))) return setWrong(i);
    setWrong(null);
    setOrder([...order, i]);
    if (left.length === 1) onDone();
  };
  return (
    <div>
      <p className="text-lg">{l(data.body)}</p>
      <ul className="mt-5 grid gap-2.5">
        {data.risks.map((r, i) => {
          const rank = order.indexOf(i) + 1;
          return (
            <li key={i}>
              <Choice disabled={rank > 0} state={rank ? "right" : wrong === i ? "wrong" : undefined} onClick={() => tap(i)}>
                <span className="flex items-center gap-3">
                  <span className="min-w-0 flex-1">{l(r.text)}<span className="mt-0.5 block text-sm font-normal text-pencil">{t("levels", { impact: r.impact, likelihood: r.likelihood })}</span></span>
                  {rank > 0 && <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent font-display font-extrabold text-paper">{rank}</span>}
                </span>
              </Choice>
            </li>
          );
        })}
      </ul>
      <div aria-live="polite">{wrong !== null && <Reply key={wrong} tone="bad">{t("bigger", { n: size(wrong) })}</Reply>}{complete && <Reply>{l(data.after)}</Reply>}</div>
      <figure className="mt-6">
        <figcaption className="mb-2 font-semibold">{t("impact")}</figcaption>
        <div dir="ltr" className="grid grid-cols-3 gap-1.5" aria-hidden>
          {[3, 2, 1].flatMap((impact) => [1, 2, 3].map((likelihood) => {
            const here = order.findIndex((i) => data.risks[i]!.impact === impact && data.risks[i]!.likelihood === likelihood) + 1;
            return (
              <div key={`${impact}${likelihood}`} className="grid h-14 place-items-center rounded-xl font-display font-extrabold" style={{ background: `color-mix(in srgb, var(--margin) ${impact * likelihood * 5}%, var(--surface))` }}>
                {here ? <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="grid size-9 place-items-center rounded-full bg-accent text-paper">{here}</motion.span> : <span className="text-pencil">{impact * likelihood}</span>}
              </div>
            );
          }))}
        </div>
        <p dir="ltr" className="mt-2 text-end font-semibold"><bdi>{t("likelihood")}</bdi></p>
      </figure>
    </div>
  );
}
