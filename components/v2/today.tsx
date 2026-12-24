"use client";

import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { DemoLesson } from "@/app/[locale]/demo/data";
import { LessonCode } from "@/components/lesson-code";
import { UnitObject } from "@/components/unit-object";
import { CARDS, CHALLENGE, type L } from "@/content/https-lesson";
import { Link } from "@/i18n/navigation";
import { completeStep, useDemoProgress } from "./progress";
import { QuestionCard } from "./question-card";

const STEPS = ["class", "challenge", "cards", "lesson"] as const;
type Step = (typeof STEPS)[number];
const WEEK = [0.5, 0.8, 0.35, 1, 0.7, 0.9];

function Countdown() {
  const [left, setLeft] = useState(42 * 60 + 10);
  useEffect(() => {
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="font-display text-4xl font-extrabold tabular-nums" dir="ltr">
      {String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}
    </span>
  );
}

function Flashcards({ onDone }: { onDone: () => void }) {
  const t = useTranslations("v2.today");
  const locale = useLocale() as keyof L;
  const [queue, setQueue] = useState([0, 1, 2]);
  const [flipped, setFlipped] = useState(false);
  const card = CARDS[queue[0] ?? 0]!;
  const answer = (known: boolean) => {
    setFlipped(false);
    const [first, ...rest] = queue;
    const next = known ? rest : [...rest, first!];
    if (next.length === 0) onDone();
    else setQueue(next);
  };
  return (
    <div className="[perspective:1000px]">
      <motion.button key={card.term} type="button" onClick={() => setFlipped((f) => !f)} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0, rotateX: flipped ? 180 : 0 }} transition={{ type: "spring", stiffness: 180, damping: 20 }} className="relative grid min-h-44 w-full rounded-[20px] bg-accent/15 [transform-style:preserve-3d]">
        <span className="grid place-content-center gap-2 p-5 text-center [backface-visibility:hidden] [grid-area:1/1]" aria-hidden={flipped}>
          <bdi className="font-display text-xl font-extrabold">{card.term}</bdi>
          <span className="text-xs text-pencil">{t("flip")}</span>
        </span>
        <span className="grid place-content-center p-5 text-center text-lg font-semibold [backface-visibility:hidden] [grid-area:1/1] [transform:rotateX(180deg)]" aria-hidden={!flipped}>
          {card.meaning[locale]}
        </span>
      </motion.button>
      <div className="mt-3 flex gap-2">
        <button type="button" disabled={!flipped} onClick={() => answer(true)} className="v2-cta flex-1">{t("know")}</button>
        <button type="button" disabled={!flipped} onClick={() => answer(false)} className="v2-cta v2-ghost flex-1">{t("again")}</button>
      </div>
    </div>
  );
}

/** Today: four things on one signal. Finishing one sends the signal to the next. */
export function Today({ lesson }: { lesson: DemoLesson }) {
  const t = useTranslations("v2.today");
  const { steps, mastery } = useDemoProgress();
  const [picked, setPicked] = useState<Step | null>(null);
  const current = STEPS.find((s) => !steps.includes(s)) ?? null;
  const open = picked ?? current;
  const left = STEPS.filter((s) => !steps.includes(s)).length;
  const finish = (s: Step) => {
    completeStep(s);
    setPicked(null);
  };
  const title: Record<Step, string> = { class: t("classTitle"), challenge: t("challengeTitle"), cards: t("cardsTitle"), lesson: t("lessonTitle") };

  const body = (s: Step) => {
    if (s === "class")
      return (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <p className="flex flex-col"><span className="text-pencil">{t("classIn")}</span><Countdown /></p>
          <button type="button" className="v2-cta" onClick={() => finish("class")}>{t("classDo")}</button>
        </div>
      );
    if (s === "challenge") return <QuestionCard question={CHALLENGE} nextLabel={t("next")} onNext={() => finish("challenge")} />;
    if (s === "cards") return <Flashcards onDone={() => finish("cards")} />;
    return (
      <div className="flex flex-wrap items-center gap-5">
        <div className="tile w-32 border-0 text-accent"><UnitObject domain="cipher" /></div>
        <div className="min-w-0 flex-1 basis-48">
          <LessonCode code={lesson.code} size="xl" mastery={mastery ?? 0.12} />
          <p className="mt-2 text-lg font-semibold">{lesson.title}</p>
          <Link href="/demo/lesson" className="v2-cta mt-4">{steps.includes("lesson") ? t("replay") : t("start")}</Link>
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-2xl px-5 pb-36 pt-6">
      <h1 className="text-3xl font-extrabold sm:text-4xl">{t("greeting", { name: t("name") })}</h1>
      <p className="mt-1 text-lg text-pencil" aria-live="polite">{t("left", { count: left })}</p>
      <div className="mt-5 flex h-14 items-end gap-2" role="img" aria-label={t("week")}>
        {[...WEEK, (STEPS.length - left) / STEPS.length].map((v, i) => (
          <motion.span key={i} initial={{ scaleY: 0 }} animate={{ scaleY: Math.max(0.12, v) }} transition={{ delay: i * 0.05, type: "spring", stiffness: 160, damping: 16 }} className={`h-full flex-1 origin-bottom rounded-lg ${i === 6 ? "bg-accent" : "bg-ink/15"}`} />
        ))}
      </div>

      <ol className="mt-8">
        {STEPS.map((s, i) => {
          const done = steps.includes(s);
          const isOpen = open === s;
          return (
            <motion.li key={s} layout="position" className="relative flex gap-4 pb-5">
              {i < STEPS.length - 1 && (
                <span className="absolute bottom-0 start-[19px] top-5 w-0.5 bg-ink/15" aria-hidden>
                  <motion.span className="absolute inset-0 origin-top bg-accent shadow-[0_0_10px_var(--accent)]" initial={false} animate={{ scaleY: done ? 1 : 0 }} transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }} />
                </span>
              )}
              <span className="relative z-10 mt-3 size-10 shrink-0">
                {s === current && <span className="v2-ring" aria-hidden />}
                <motion.span initial={false} animate={{ scale: done ? [1, 1.35, 1] : 1 }} transition={{ duration: 0.45, delay: done ? 0 : 0.3 }} className={`grid size-10 place-items-center rounded-full border-2 ${done ? "border-accent bg-accent text-paper" : s === current ? "border-accent bg-surface" : "border-ruling bg-surface"}`}>
                  {done && <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 13l4 4L19 7" /></svg>}
                </motion.span>
              </span>
              <motion.section layout className="v2-glass min-w-0 flex-1 overflow-hidden" style={{ borderRadius: 24 }}>
                <button type="button" aria-expanded={isOpen} onClick={() => setPicked(s)} className="flex min-h-16 w-full items-center justify-between gap-3 px-5 py-3 text-start leading-snug">
                  <span className={`font-display text-lg font-extrabold ${done && !isOpen ? "text-pencil" : ""}`}>{title[s]}</span>
                  {done && <span className="text-xs font-semibold text-accent">{t("done")}</span>}
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} onAnimationComplete={() => document.getElementById(`step-${s}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" })}>
                      <div id={`step-${s}`} className="scroll-mb-32 px-5 pb-5">{body(s)}</div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.section>
            </motion.li>
          );
        })}
      </ol>
      {left === 0 && (
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="v2-glass p-6 text-center">
          <p className="shine font-display text-2xl font-extrabold">{t("finishTitle")}</p>
          <p className="text-pencil">{t("finishBody")}</p>
        </motion.div>
      )}
    </div>
  );
}
