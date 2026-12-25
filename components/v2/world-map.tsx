"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type { DemoLesson, DemoUnit } from "@/app/[locale]/demo/data";
import { LessonCode } from "@/components/lesson-code";
import { UnitObject } from "@/components/unit-object";
import { Link } from "@/i18n/navigation";
import { domainClass } from "@/lib/db/domain";
import { useDemoProgress } from "./progress";

const ROW = 116;
/** Horizontal position (percent from the start edge) of each lesson, a slow wave down the page. */
const WAVE = [24, 50, 76, 50];
const x = (i: number) => WAVE[i % WAVE.length]!;

function pathFor(from: number, count: number): string {
  let d = `M ${x(from)} ${ROW / 2}`;
  for (let i = 1; i < count; i++) {
    const y0 = ROW * (i - 0.5);
    d += ` C ${x(from + i - 1)} ${y0 + ROW / 2}, ${x(from + i)} ${y0 + ROW / 2}, ${x(from + i)} ${y0 + ROW}`;
  }
  return d;
}

type State = "done" | "current" | "upcoming";
const nodeClass = (state: State) =>
  `relative grid size-20 place-items-center rounded-full border-2 bg-surface no-underline transition-transform active:scale-90 ${state === "upcoming" ? "border-ruling" : "border-accent"} ${state === "current" ? "shadow-[0_0_40px_-6px_var(--accent)]" : ""}`;

/** The curriculum as one path. Each unit tints the whole screen with its colour as it scrolls in. */
export function WorldMap({ units, currentId, hrefBase, known }: { /** real app: how much of each lesson the student answers correctly, 0 to 1 */ known?: Record<string, number>; units: DemoUnit[]; /** latest lesson taught, null before the first class */ currentId?: string | null; /** real app: nodes link to `hrefBase + id` */ hrefBase?: string }) {
  const t = useTranslations("v2.map");
  const { mastery } = useDemoProgress();
  const live = hrefBase !== undefined;
  const root = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<{ lesson: DemoLesson; unit: DemoUnit } | null>(null);

  const all = units.flatMap((u) => u.lessons);
  const demoIndex = all.findIndex((l) => l.code === "2-1");
  const currentIndex = live ? all.findIndex((l) => l.id === currentId) : mastery === null ? demoIndex : demoIndex + 1;
  const starts = units.map((_, i) => units.slice(0, i).reduce((n, u) => n + u.lessons.length, 0));

  useEffect(() => {
    const el = root.current;
    const shell = el?.closest<HTMLElement>(".v2");
    if (!el || !shell) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) shell.style.setProperty("--amb", `var(--d-${(e.target as HTMLElement).dataset.domain})`);
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    el.querySelectorAll("[data-domain]").forEach((s) => io.observe(s));
    el.querySelector("[data-current]")?.scrollIntoView({ block: "center" });
    return () => {
      io.disconnect();
      shell.style.removeProperty("--amb");
    };
  }, []);

  // Real lessons fill from the student's own answers only; a lesson without answers stays an outline.
  const masteryOf = (i: number) => (live ? (known?.[all[i]?.id ?? ""] ?? 0) : i === demoIndex ? (mastery ?? 0.12) : i < currentIndex ? 0.7 + ((i * 7) % 4) * 0.1 : 0);
  const pickedIndex = picked ? all.findIndex((l) => l.id === picked.lesson.id) : -1;

  return (
    <div ref={root} className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-extrabold sm:text-4xl">{t("title")}</h1>
      <p className="mt-1 text-lg text-pencil">{live && currentIndex < 0 ? t("start") : t("progress", { done: live ? currentIndex + 1 : Math.max(0, currentIndex), total: all.length })}</p>
      {live && <p className="mt-1 text-pencil">{t("fillHint")}</p>}

      {units.map((unit, u) => {
        const start = starts[u]!;
        const count = unit.lessons.length;
        const reached = Math.min(count - 1, Math.max(0, currentIndex - start));
        const d = pathFor(start, count);
        return (
          <section key={unit.id} data-domain={unit.domain} className={`${domainClass(unit.domain)} mt-10`} aria-labelledby={`u-${unit.id}`}>
            <div className="v2-glass tile flex items-center gap-4 p-5">
              <div className="w-24 shrink-0 text-accent sm:w-32">
                <UnitObject domain={unit.domain} />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-accent">{t("unit", { code: unit.code })}</p>
                <h2 id={`u-${unit.id}`} className="text-xl font-extrabold leading-snug">{unit.title}</h2>
              </div>
            </div>
            <ol className="relative mt-4" style={{ height: ROW * count }}>
              <svg viewBox={`0 0 100 ${ROW * count}`} preserveAspectRatio="none" className="absolute inset-0 size-full rtl:-scale-x-100" aria-hidden>
                <path d={d} className="v2-wire" strokeWidth={4} vectorEffect="non-scaling-stroke" />
                {currentIndex > start && reached > 0 && (
                  <motion.path d={pathFor(start, reached + 1)} className="v2-live" strokeWidth={4} vectorEffect="non-scaling-stroke" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.8 }} />
                )}
              </svg>
              {unit.lessons.map((lesson, i) => {
                const index = start + i;
                const state = index < currentIndex ? "done" : index === currentIndex ? "current" : "upcoming";
                // Inside the link, so tapping the name works too.
                const label = (
                  <span aria-hidden className={`absolute top-1/2 line-clamp-3 -translate-y-1/2 text-start font-sans text-sm font-semibold leading-snug ${x(index) > 60 ? "end-full me-3 w-40 text-end" : `start-full ms-3 ${x(index) < 40 ? "w-40" : "w-24 sm:w-44"}`} ${state === "upcoming" ? "text-pencil" : "text-ink"}`}>
                    {lesson.title}
                  </span>
                );
                return (
                  <li key={lesson.id} data-current={state === "current" || undefined} className="absolute -translate-y-1/2 translate-x-[-50%] rtl:translate-x-[50%]" style={{ top: ROW * (i + 0.5), insetInlineStart: `${x(index)}%` }}>
                    {live ? (
                      <Link href={`${hrefBase}${lesson.id}`} aria-label={`${lesson.code} ${lesson.title}${masteryOf(index) > 0 ? `, ${t("known", { percent: Math.round(masteryOf(index) * 100) })}` : ""}`} className={nodeClass(state)}>
                        {state === "current" && <span className="v2-ring" aria-hidden />}
                        <span aria-hidden><LessonCode code={lesson.code} size="md" mastery={masteryOf(index)} /></span>
                        {label}
                      </Link>
                    ) : (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      whileHover={{ scale: 1.06 }}
                      onClick={() => setPicked({ lesson, unit })}
                      aria-label={`${lesson.code} ${lesson.title}, ${t(state)}`}
                      className={nodeClass(state)}
                    >
                      {state === "current" && <span className="v2-ring" aria-hidden />}
                      <span aria-hidden><LessonCode code={lesson.code} size="md" mastery={masteryOf(index)} /></span>
                      {label}
                    </motion.button>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}

      <Dialog.Root open={picked !== null} onOpenChange={(o) => !o && setPicked(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
          {picked && (
            <Dialog.Content aria-describedby={undefined} className={`v2-sheet ${domainClass(picked.unit.domain)}`}>
              <LessonCode code={picked.lesson.code} size="xl" mastery={masteryOf(pickedIndex)} />
              <Dialog.Title className="mt-2 text-xl font-extrabold">{picked.lesson.title}</Dialog.Title>
              <p className="mt-1 text-pencil">{t(pickedIndex < currentIndex ? "done" : pickedIndex === currentIndex ? "current" : "upcoming")}</p>
              {pickedIndex === demoIndex ? (
                <Link href="/demo/lesson" className="v2-cta mt-5 w-full">{t("open")}</Link>
              ) : (
                <p className="mt-5">{t("soon")}</p>
              )}
              <Dialog.Close className="v2-cta v2-ghost mt-3 w-full">{t("close")}</Dialog.Close>
            </Dialog.Content>
          )}
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
