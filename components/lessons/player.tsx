"use client";

import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { LessonCode } from "@/components/lesson-code";
import { CipherSim, MfaSim, TlsSim } from "@/components/v2/sims";
import type { Activity, InteractiveLesson } from "@/content/lessons/types";
import { Link } from "@/i18n/navigation";
import { Hook, Match, Quiz, Story, Trap, useL } from "./basics";
import { Firewall, Incident, Risk, Zones } from "./security";

type Saved = "idle" | "saving" | "saved" | "failed";
export type PlayerProps = {
  lesson: InteractiveLesson;
  /** Which edition's page numbers to show. */
  edition: "ar" | "en";
  start?: number;
  exitHref: string;
  after: { href: string; label: string }[];
  /** Absent in the teacher's preview: nothing is recorded. */
  save?: (right: number, total: number) => Promise<boolean>;
  /** The teacher moves freely between steps while reviewing. */
  review?: boolean;
};

function Sim({ activity, onDone, onScore }: { activity: Activity; onDone: () => void; onScore: (right: number, total: number) => void }) {
  switch (activity.kind) {
    case "hook": return <Hook data={activity} onDone={onDone} />;
    case "cipher": return <CipherSim onDone={onDone} />;
    case "tls": return <TlsSim onDone={onDone} />;
    case "mfa": return <MfaSim onDone={onDone} />;
    case "match": return <Match data={activity} onDone={onDone} />;
    case "firewall": return <Firewall data={activity} onDone={onDone} />;
    case "zones": return <Zones data={activity} onDone={onDone} />;
    case "incident": return <Incident data={activity} onDone={onDone} />;
    case "risk": return <Risk data={activity} onDone={onDone} />;
    case "trap": return <Trap data={activity} onDone={onDone} />;
    case "quiz": return <Quiz data={activity} onScore={onScore} />;
    case "story": return <Story data={activity} />;
  }
}

/** These bring their own heading. */
const OWN_TITLE = new Set<Activity["kind"]>(["cipher", "tls", "mfa"]);

/** One lesson, one thing on screen at a time. The step is kept in the address, so a phone that reloads comes back to it. */
export function LessonPlayer({ lesson, edition, start = 0, exitHref, after, save, review = false }: PlayerProps) {
  const t = useTranslations("play");
  const l = useL();
  const total = lesson.steps.length;
  const [at, setAt] = useState(() => Math.min(Math.max(0, start), total - 1));
  const [ready, setReady] = useState(false);
  const [score, setScore] = useState<{ right: number; total: number } | null>(null);
  const [finished, setFinished] = useState(false);
  const [saved, setSaved] = useState<Saved>("idle");
  const top = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const step = lesson.steps[at]!;

  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo({ top: 0 });
    top.current?.focus({ preventScroll: true });
  }, [at, finished]);

  const store = async (s: { right: number; total: number }) => {
    if (!save) return;
    setSaved("saving");
    setSaved((await save(s.right, s.total).catch(() => false)) ? "saved" : "failed");
  };
  const go = (to: number) => {
    moved.current = true;
    setReady(false);
    setFinished(false);
    setAt(to);
    const url = new URL(window.location.href);
    url.searchParams.set("step", String(to + 1));
    window.history.replaceState(null, "", url);
  };
  const next = (s = score) => {
    if (at + 1 < total) return go(at + 1);
    moved.current = true;
    setFinished(true);
    // Reached the end after a reload that skipped the questions: send them back rather than record nothing.
    if (s) void store(s);
  };
  const quizAt = lesson.steps.findIndex((s) => s.activity.kind === "quiz");
  const canGo = review || ready || step.activity.kind === "story";

  return (
    <div data-solving className="mx-auto flex min-h-[85dvh] w-full max-w-xl flex-col">
      <header className="sticky top-0 z-20 -mx-5 flex items-center gap-4 rounded-b-3xl bg-paper/90 px-5 py-3 backdrop-blur-lg">
        <Link href={exitHref} aria-label={t("exit")} className="grid size-11 shrink-0 place-items-center rounded-full bg-ink/8 text-ink">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{finished ? t("done") : t("step", { n: at + 1, total })}</p>
          <div className="mt-1.5 flex gap-1" aria-hidden={!review}>
            {lesson.steps.map((s, i) => {
              const bar = <span className="block h-1.5 overflow-hidden rounded-full bg-ink/15"><motion.span className="block h-full origin-left bg-accent rtl:origin-right" initial={false} animate={{ scaleX: finished || i < at || (i === at && canGo && !review) ? 1 : i === at ? 0.4 : 0 }} /></span>;
              return review
                ? <button key={s.id} type="button" onClick={() => go(i)} aria-label={l(s.title)} aria-current={i === at && !finished ? "step" : undefined} className="min-h-6 flex-1">{bar}</button>
                : <span key={s.id} className="flex-1">{bar}</span>;
            })}
          </div>
        </div>
      </header>

      <div ref={top} tabIndex={-1} className="flex-1 pt-5 pb-6 outline-none">
        <AnimatePresence mode="wait">
          <motion.div key={finished ? "end" : at} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.22 }}>
            {finished ? (
              <Finish lesson={lesson} score={score} saved={saved} retry={() => score && void store(score)} toQuiz={() => go(quizAt)} after={after} recorded={Boolean(save)} />
            ) : (
              <>
                {!OWN_TITLE.has(step.activity.kind) && <h1 className="mb-3 text-2xl font-extrabold">{l(step.title)}</h1>}
                <Sim activity={step.activity} onDone={() => setReady(true)} onScore={(right, n) => { const s = { right, total: n }; setScore(s); next(s); }} />
                {step.note && ready && <p className="mt-5 text-pencil">{l(step.note)}</p>}
                <p className="mt-6 text-sm text-pencil">{step.page ? t("page", { page: step.page[edition] }) : step.activity.kind === "quiz" || step.activity.kind === "story" ? null : t("notInBook")}</p>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {!finished && canGo && (
        <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="sticky bottom-0 z-20 -mx-5 bg-gradient-to-t from-paper from-60% to-transparent px-5 pt-6 pb-4">
          <button type="button" className="v2-cta w-full" onClick={() => next()}>{t(at + 1 === total ? "finish" : "next")}</button>
        </motion.div>
      )}
    </div>
  );
}

function Finish({ lesson, score, saved, retry, toQuiz, after, recorded }: { lesson: InteractiveLesson; score: { right: number; total: number } | null; saved: Saved; retry: () => void; toQuiz: () => void; after: PlayerProps["after"]; recorded: boolean }) {
  const t = useTranslations("play");
  // A teacher who skipped the questions while reviewing is not asked to answer them.
  if (!score && recorded)
    return (
      <div className="pt-10 text-center">
        <h1 className="text-3xl font-extrabold">{t("almost")}</h1>
        <p className="mt-2 text-lg">{t("almostBody")}</p>
        <button type="button" className="v2-cta mt-6 w-full" onClick={toQuiz}>{t("toQuiz")}</button>
      </div>
    );
  return (
    <div className="pt-6 text-center">
      <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 16 }}><LessonCode code={lesson.code} size="xl" mastery={score ? score.right / score.total : 1} /></motion.div>
      <h1 className="mt-5 text-3xl font-extrabold">{t("finished")}</h1>
      {score && <p className="mt-2 text-lg">{t("score", score)}</p>}
      <div aria-live="polite" className="mt-2">
        {recorded && saved === "saved" && <p className="text-pencil">{t("saved")}</p>}
        {recorded && saved === "saving" && <p className="text-pencil">{t("saving")}</p>}
        {recorded && saved === "failed" && <><p className="font-semibold text-margin">{t("notSaved")}</p><button type="button" className="v2-cta mt-3 w-full" onClick={retry}>{t("retry")}</button></>}
      </div>
      <div className="mt-7 grid gap-3">
        {after.map((a, i) => <Link key={a.href} href={a.href} className={`v2-cta w-full ${i ? "v2-ghost" : ""}`}>{a.label}</Link>)}
      </div>
    </div>
  );
}
