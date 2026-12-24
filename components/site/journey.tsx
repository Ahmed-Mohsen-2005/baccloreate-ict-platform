"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Link } from "@/i18n/navigation";
import { domainClass, type Domain } from "@/lib/db/domain";
import { WORD_MAX, cleanWord, wordFacts } from "@/lib/journey";
import { Scene } from "./scenes";

export type JourneyUnit = { code: string; domain: Domain; title: string; lang: "ar" | "en"; href: string };

const STEP_MS = 3000;
const QUERY = "(prefers-reduced-motion: reduce)";
const useReducedMotion = () =>
  useSyncExternalStore(
    (notify) => {
      const media = window.matchMedia(QUERY);
      media.addEventListener("change", notify);
      return () => media.removeEventListener("change", notify);
    },
    () => window.matchMedia(QUERY).matches,
    () => false,
  );

/** The landing hero: one word typed by the visitor passes through every unit. Nothing leaves the browser. */
export function Journey({ units, intro, children }: { units: JourneyUnit[]; intro: React.ReactNode; children?: React.ReactNode }) {
  const t = useTranslations("journey");
  const [draft, setDraft] = useState("");
  const [word, setWord] = useState(() => t("defaultWord"));
  const [invalid, setInvalid] = useState(false);
  const [{ step, run }, setPosition] = useState({ step: 0, run: 0 });
  const [wantsPlay, setWantsPlay] = useState(true);
  const reduced = useReducedMotion();

  const last = units.length - 1;
  const playing = wantsPlay && !reduced && step < last;

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setPosition((p) => ({ ...p, step: p.step + 1 })), STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, step, run]);

  const unit = units[step];
  if (!unit) return <>{intro}</>;

  const restart = () => {
    setPosition((p) => ({ step: 0, run: p.run + 1 }));
    setWantsPlay(true);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = cleanWord(draft);
    setInvalid(!next);
    if (!next) return;
    setWord(next);
    restart();
  };
  const goTo = (i: number) => {
    setWantsPlay(false);
    setPosition((p) => ({ step: i, run: p.run + 1 }));
  };

  const facts = wordFacts(word);
  const caption = t(`scene.${unit.domain}`, { letters: facts.letters, first: facts.first, guess: t(facts.script === "ar" ? "labels.ar" : "labels.en") });
  const labels = {
    word: t("labels.word"), letters: t("labels.letters"), first: t("labels.first"), language: t("labels.language"), distinct: t("labels.distinct"),
    browser: t("labels.browser"), server: t("labels.server"), ar: t("labels.ar"), en: t("labels.en"),
  };

  return (
    <section aria-labelledby="hero-title" className={domainClass(unit.domain)}>
      <div className="mx-auto grid max-w-6xl items-center gap-x-12 gap-y-7 px-5 pb-10 pt-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:pb-16 lg:pt-12">
        <div>
          {intro}
          <form onSubmit={submit} className="mt-6 max-w-md" noValidate>
            <label htmlFor="journey-word" className="font-semibold">{t("inputLabel")}</label>
            <div className="mt-2 flex gap-2">
              <input
                id="journey-word" dir="auto" value={draft} maxLength={WORD_MAX * 2} placeholder={t("placeholder")} autoComplete="off" spellCheck={false}
                onChange={(e) => { setDraft(e.target.value); setInvalid(false); }}
                aria-invalid={invalid} aria-describedby="journey-note"
                className="min-h-14 w-full min-w-0 flex-1 rounded-[18px] border-2 border-ink/20 bg-surface px-4 text-lg font-semibold placeholder:font-normal placeholder:text-pencil"
              />
              <button type="submit" className="v2-cta shrink-0">{t("send")}</button>
            </div>
            <p id="journey-note" role={invalid ? "alert" : undefined} className={`mt-2 text-sm ${invalid ? "font-semibold text-margin" : "text-pencil"}`}>{t(invalid ? "invalid" : "privacy")}</p>
          </form>
          {children}
        </div>

        <div className="min-w-0">
          <div dir="ltr" className="mx-auto max-w-xl lg:max-w-none" key={`${run}-${step}`}>
            <Scene domain={unit.domain} word={word} labels={labels} description={caption} />
          </div>
          <ol className="jn-rail mt-4" aria-label={t("stops")} style={{ ["--at" as string]: last ? step / last : 0 }}>
            {units.map((u, i) => (
              <li key={u.code} className={domainClass(u.domain)}>
                <button type="button" className="jn-stop" onClick={() => goTo(i)} aria-label={t("stop", { code: u.code, title: u.title })} aria-current={i === step ? "step" : undefined} data-passed={i < step}>{u.code}</button>
              </li>
            ))}
          </ol>
          <div className="mt-4 min-h-32">
            <h2 className="text-lg font-extrabold">
              <Link href={unit.href} lang={unit.lang} className="inline-flex min-h-11 items-center underline decoration-accent decoration-2 underline-offset-8">{unit.title}</Link>
            </h2>
            <p aria-live={playing ? "off" : "polite"} className="mt-1 text-pencil">{caption}</p>
          </div>
          {!reduced && (
            <button type="button" onClick={() => (step === last ? restart() : setWantsPlay(!wantsPlay))} className="inline-flex min-h-11 items-center gap-2.5 font-semibold">
              <svg viewBox="0 0 24 24" className="size-5 text-accent" fill="currentColor" aria-hidden><path d={playing ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4l13 8-13 8z"} /></svg>
              {t(step === last ? "replay" : playing ? "pause" : "play")}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
