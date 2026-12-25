"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { badRegion, correct, score, train, UNTRAINED, type Example, type Model } from "@/lib/tiny-model";

const START: Example[] = [{ x: 0.14, y: 0.24, bad: false }, { x: 0.3, y: 0.12, bad: false }, { x: 0.74, y: 0.82, bad: true }];
const clamp = (n: number) => Math.min(0.96, Math.max(0.04, n));
const STEPS = 600;

function Mark({ x, y, bad, r = 2.6 }: { x: number; y: number; bad: boolean; r?: number }) {
  const cx = x * 100, cy = 100 - y * 100;
  return bad
    ? <path d={`M${cx} ${cy - r * 1.25}L${cx + r * 1.2} ${cy + r * 0.9}H${cx - r * 1.2}Z`} className="tm-bad" />
    : <circle cx={cx} cy={cy} r={r} className="tm-ok" />;
}

/** The visitor teaches a real model: every example moves its line, and it can then be asked about a new message. */
export function TrainModel() {
  const t = useTranslations("landing.train");
  const [examples, setExamples] = useState(START);
  const [bad, setBad] = useState(true);
  const [model, setModel] = useState<Model>(() => train(UNTRAINED, START, STEPS));
  const [asked, setAsked] = useState<{ x: number; y: number } | null>(null);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const learn = (next: Example[]) => {
    setExamples(next);
    setAsked(null);
    cancelAnimationFrame(frame.current);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setModel(train(model, next, STEPS));
    // The same training, shown a few steps at a time.
    let current = model, left = 40;
    const tick = () => {
      current = train(current, next, STEPS / 40);
      setModel(current);
      if (--left > 0) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };
  const add = (x: number, y: number) => learn([...examples, { x: clamp(x), y: clamp(y), bad }].slice(-40));
  const addRandom = () => {
    const near = () => 0.05 + Math.random() * 0.42;
    add(bad ? 1 - near() : near(), bad ? 1 - near() : near());
  };

  const right = correct(model, examples);
  const chance = asked ? score(model, asked.x, asked.y) : 0;

  return (
    <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14">
      <div>
        <h2 id="train-title" className="text-2xl font-extrabold sm:text-3xl">{t("title")}</h2>
        <p className="mt-3 max-w-prose text-lg text-pencil">{t("lead")}</p>
        <fieldset className="mt-5">
          <legend className="font-semibold">{t("pick")}</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {[false, true].map((b) => (
              <button key={String(b)} type="button" aria-pressed={bad === b} onClick={() => setBad(b)} className="tm-kind">
                <svg viewBox="0 0 12 12" className="size-4 shrink-0" aria-hidden>{b ? <path d="M6 1l5 9.5H1Z" className="tm-bad" /> : <circle cx="6" cy="6" r="4.8" className="tm-ok" />}</svg>
                {t(b ? "bad" : "ok")}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="mt-3 flex flex-wrap gap-x-5">
          <button type="button" onClick={addRandom} className="min-h-11 font-semibold underline underline-offset-4">{t("addOne")}</button>
          <button type="button" onClick={() => learn(START)} className="min-h-11 underline underline-offset-4">{t("reset")}</button>
        </div>
      </div>

      <div className="w-full max-w-[27rem] lg:justify-self-center">
        <p className="mb-1.5 text-sm text-pencil">{t("yAxis")}</p>
        <svg viewBox="0 0 100 100" className="tm-board" role="img" aria-label={t("board")}
          onClick={(e) => { const b = e.currentTarget.getBoundingClientRect(); add((e.clientX - b.left) / b.width, 1 - (e.clientY - b.top) / b.height); }}>
          <polygon points={badRegion(model).map(([x, y]) => `${x * 100},${100 - y * 100}`).join(" ")} className="tm-region" />
          {examples.map((e, i) => <Mark key={i} {...e} />)}
          {asked && <g className="jn-pop"><circle cx={asked.x * 100} cy={100 - asked.y * 100} r="5" className="tm-ask" /><text x={asked.x * 100} y={102.4 - asked.y * 100} textAnchor="middle" className="tm-ask-text">?</text></g>}
        </svg>
        <p className="mt-1.5 text-end text-sm text-pencil">{t("xAxis")}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3">
          <button type="button" onClick={() => setAsked({ x: 0.08 + Math.random() * 0.84, y: 0.08 + Math.random() * 0.84 })} className="v2-cta">{t("ask")}</button>
          <p aria-live="polite" className="min-w-0 flex-1 basis-48 font-semibold">
            {asked ? t(chance >= 0.5 ? "saysBad" : "saysOk", { sure: Math.round(Math.max(chance, 1 - chance) * 100) }) : t("accuracy", { right, total: examples.length })}
          </p>
        </div>
      </div>
    </div>
  );
}
