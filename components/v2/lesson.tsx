"use client";

import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { DemoLesson } from "@/app/[locale]/demo/data";
import { LessonCode } from "@/components/lesson-code";
import { QUIZ } from "@/content/https-lesson";
import { Link } from "@/i18n/navigation";
import { saveMastery } from "./progress";
import { QuestionCard } from "./question-card";
import { CipherSim, MfaSim, TlsSim } from "./sims";

const STAGES = ["s1", "s2", "s3", "s4"] as const;

function Quiz({ onDone }: { onDone: (firstTryRight: number) => void }) {
  const t = useTranslations("v2.quiz");
  const [queue, setQueue] = useState(QUIZ.map((_, i) => i));
  const [turn, setTurn] = useState(0);
  const [score, setScore] = useState(0);
  const question = QUIZ[queue[0] ?? 0]!;
  const next = (right: boolean) => {
    const [first, ...rest] = queue;
    const newScore = score + (right && turn < QUIZ.length ? 1 : 0);
    const nextQueue = right ? rest : [...rest, first!];
    setScore(newScore);
    if (nextQueue.length === 0) return onDone(newScore);
    setQueue(nextQueue);
    setTurn(turn + 1);
  };
  return (
    <div>
      <p className="mb-3 font-semibold text-accent" aria-live="polite">{t("left", { n: queue.length })}</p>
      <motion.div key={turn} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}>
        <QuestionCard question={question} nextLabel={t("next")} wrongNote={t("back")} onNext={next} />
      </motion.div>
    </div>
  );
}

function Finish({ lesson, right }: { lesson: DemoLesson; right: number }) {
  const t = useTranslations("v2.finish");
  return (
    <div className="grid min-h-[70dvh] place-content-center text-center">
      <div className="relative mx-auto size-52">
        {[0, 1, 2].map((i) => (
          <motion.span key={i} aria-hidden className="absolute inset-0 rounded-full border-2 border-accent" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1.7, opacity: [0, 0.8, 0] }} transition={{ delay: 0.6 + i * 0.25, duration: 1.5, ease: "easeOut" }} />
        ))}
        <motion.svg viewBox="0 0 100 100" className="size-full text-accent" fill="none" stroke="currentColor" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" aria-hidden initial={{ rotate: -90, scale: 0.5, opacity: 0 }} animate={{ rotate: [-90, 0, 90, 90], scale: 1, opacity: 1 }} transition={{ duration: 1.1, times: [0, 0.45, 0.85, 1] }}>
          <circle cx={50} cy={26} r={16} />
          <path d="M50 42V88M50 72h14M50 84h18" />
        </motion.svg>
      </div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>
        <h1 className="shine mt-6 text-4xl font-extrabold">{t("title")}</h1>
        <p className="mt-2 text-lg">{t("body", { right, total: QUIZ.length })}</p>
        <p className="mt-4 flex items-center justify-center gap-3 font-semibold">
          <LessonCode code={lesson.code} size="lg" mastery={right / QUIZ.length} /> {t("key")}
        </p>
        <Link href="/demo/map" className="v2-cta mt-8 w-full">{t("map")}</Link>
        <Link href="/demo" className="v2-cta v2-ghost mt-3 w-full">{t("today")}</Link>
      </motion.div>
    </div>
  );
}

/** A lesson is four things to do, one per screen. The signal in the header fills as you go. */
export function LessonPlayer({ lesson }: { lesson: DemoLesson }) {
  const t = useTranslations("v2.lesson");
  const [stage, setStage] = useState(0);
  const [ready, setReady] = useState(false);
  const [right, setRight] = useState(0);
  const finished = stage === STAGES.length;
  const done = () => setReady(true);
  const next = () => {
    setReady(false);
    setStage(stage + 1);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="mx-auto max-w-xl px-5 pb-32">
      {!finished && (
        <header className="sticky top-0 z-20 -mx-5 flex items-center gap-4 rounded-b-3xl bg-paper/80 px-5 py-3 backdrop-blur-lg">
          <Link href="/demo" aria-label={t("exit")} className="grid size-11 shrink-0 place-items-center rounded-full bg-ink/8 text-ink">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
          </Link>
          <ol aria-label={t("progress")} className="flex flex-1 gap-2">
            {STAGES.map((s, i) => (
              <li key={s} aria-current={i === stage ? "step" : undefined} className={`flex-1 text-center text-xs font-semibold ${i === stage ? "text-ink" : "text-pencil"}`}>
                <span className="mb-1 block h-1.5 overflow-hidden rounded-full bg-ink/15">
                  <motion.span className="block h-full origin-left bg-accent rtl:origin-right" initial={false} animate={{ scaleX: i < stage || (i === stage && ready) ? 1 : i === stage ? 0.35 : 0 }} />
                </span>
                {t(s)}
              </li>
            ))}
          </ol>
        </header>
      )}
      <AnimatePresence mode="wait">
        <motion.div key={stage} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.25 }} className="pt-5">
          {stage === 0 && <CipherSim onDone={done} />}
          {stage === 1 && <TlsSim onDone={done} />}
          {stage === 2 && <MfaSim onDone={done} />}
          {stage === 3 && <Quiz onDone={(n) => { setRight(n); saveMastery(n / QUIZ.length); next(); }} />}
          {finished && <Finish lesson={lesson} right={right} />}
        </motion.div>
      </AnimatePresence>
      <AnimatePresence>
        {ready && !finished && (
          <motion.div initial={{ y: 120 }} animate={{ y: 0 }} exit={{ y: 120 }} className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-xl bg-gradient-to-t from-paper to-transparent p-5">
            <button type="button" className="v2-cta w-full" onClick={next}>{t("next")}</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
