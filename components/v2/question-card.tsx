"use client";

import { motion } from "motion/react";
import { useLocale } from "next-intl";
import { useRef, useState } from "react";
import type { L, Question } from "@/content/https-lesson";

/** One question with instant feedback. `onNext` receives whether the first pick was right. */
export function QuestionCard({ question, nextLabel, wrongNote, onNext }: { question: Question; nextLabel: string; wrongNote?: string; onNext: (right: boolean) => void }) {
  const locale = useLocale() as keyof L;
  const [pick, setPick] = useState<number | null>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const right = pick === question.answer;
  return (
    <div>
      <p className="text-lg font-semibold">{question.stem[locale]}</p>
      <div className="mt-4 flex flex-col gap-2.5">
        {question.options.map((o, i) => (
          <motion.button
            key={o.en}
            type="button"
            disabled={pick !== null}
            onClick={() => setPick(i)}
            data-state={pick === null ? undefined : i === question.answer ? "right" : i === pick ? "wrong" : undefined}
            animate={pick === i ? (right ? { scale: [1, 1.03, 1] } : { x: [0, -8, 8, -5, 5, 0] }) : {}}
            transition={{ duration: 0.4 }}
            className="v2-opt"
          >
            {o[locale]}
          </motion.button>
        ))}
      </div>
      <div ref={feedback} aria-live="polite" className="scroll-mb-32">
        {pick !== null && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} onAnimationComplete={() => feedback.current?.scrollIntoView({ block: "nearest", behavior: "smooth" })} className="mt-4">
            <p>{question.why[locale]}</p>
            {!right && wrongNote && <p className="mt-1 text-sm font-semibold text-margin">{wrongNote}</p>}
            <button type="button" className="v2-cta mt-4 w-full" onClick={() => onNext(right)}>{nextLabel}</button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
