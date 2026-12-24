"use client";

import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { FACTORS, TLS, type L } from "@/content/https-lesson";
import { caesar } from "@/lib/cipher";

const ALPHABET = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];

function Wheel({ value, onChange, label }: { value: number; onChange: (k: number) => void; label: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ angle: number; key: number } | null>(null);
  const angleOf = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI;
  };
  const ring = (radius: number, size: number) =>
    ALPHABET.map((ch, i) => (
      <text key={ch} transform={`rotate(${(i * 360) / 26}) translate(0 ${-radius})`} textAnchor="middle" dominantBaseline="central" fontSize={size} fontWeight={700} fill="currentColor">
        {ch}
      </text>
    ));
  return (
    <div className="mx-auto w-full max-w-72" dir="ltr">
      <svg
        ref={svg}
        viewBox="-110 -110 220 220"
        className="w-full cursor-grab touch-none select-none active:cursor-grabbing"
        aria-hidden
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { angle: angleOf(e), key: value };
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const steps = Math.round(((drag.current.angle - angleOf(e)) * 26) / 360);
          onChange((((drag.current.key + steps) % 26) + 26) % 26);
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <circle r={107} fill="var(--surface)" stroke="var(--ruling)" strokeWidth={2} />
        <g className="text-ink">{ring(92, 13)}</g>
        <g className="text-accent transition-transform duration-200 ease-out motion-reduce:transition-none" style={{ transform: `rotate(${(-value * 360) / 26}deg)` }}>
          <circle r={77} fill="color-mix(in srgb, var(--accent) 18%, var(--surface))" stroke="var(--accent)" strokeWidth={2} />
          {ring(63, 12)}
        </g>
        <path d="M-8 -109 L8 -109 L0 -99 Z" fill="var(--accent)" />
        <circle r={40} fill="var(--accent)" />
        <text textAnchor="middle" dominantBaseline="central" fontSize={34} fontWeight={800} fill="var(--paper)">{value}</text>
      </svg>
      <input type="range" min={0} max={25} value={value} onChange={(e) => onChange(Number(e.target.value))} aria-label={label} className="mt-2 h-11 w-full accent-[var(--accent)]" />
    </div>
  );
}

function Reader({ name, text, alert }: { name: string; text: string; alert?: boolean }) {
  return (
    <div className={`rounded-[18px] p-3.5 ${alert ? "bg-margin/12" : "bg-ink/6"}`}>
      <p className={`text-xs font-semibold ${alert ? "text-margin" : "text-pencil"}`}>{name}</p>
      <p dir="ltr" className="min-h-7 break-words font-mono text-lg font-medium">{text}</p>
    </div>
  );
}

/** Stage 1: encrypt a message, then watch 25 keys fall to brute force. */
export function CipherSim({ onDone }: { onDone: () => void }) {
  const t = useTranslations("v2.cipher");
  const [message, setMessage] = useState("Meet me at five");
  const [key, setKey] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [running, setRunning] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setRunning(false);
  };
  useEffect(() => () => void (timer.current && clearInterval(timer.current)), []);

  const sent = caesar(message, key);
  const cracked = !running && attempt > 0;
  const reset = () => {
    stop();
    setAttempt(0);
  };
  const crack = () => {
    let n = 1;
    setAttempt(1);
    if (n === key) return onDone();
    setRunning(true);
    timer.current = setInterval(() => {
      n += 1;
      setAttempt(n);
      if (n >= key) {
        stop();
        onDone();
      }
    }, 130);
  };

  return (
    <div>
      <h1 className="text-2xl font-extrabold">{t("title")}</h1>
      <p className="mt-1 text-pencil">{t("body")}</p>
      <label className="mt-5 block text-xs font-semibold text-pencil">
        {t("message")}
        <input dir="ltr" value={message} maxLength={32} onChange={(e) => { reset(); setMessage(e.target.value); }} className="mt-1 block min-h-14 w-full rounded-[18px] border-[1.5px] border-ink/15 bg-surface px-4 text-lg text-ink" />
      </label>
      <div className="mt-5"><Wheel value={key} onChange={(k) => { if (k !== key) { reset(); setKey(k); } }} label={t("wheel")} /></div>
      <div className="mt-3 grid gap-2.5">
        <Reader name={running ? t("trying", { n: attempt }) : cracked ? t("cracked", { n: attempt }) : t("spy")} text={attempt > 0 ? caesar(sent, -attempt) : sent} alert={key === 0 || cracked} />
        <Reader name={t("friend")} text={message} />
      </div>
      <div aria-live="polite">
        {cracked ? (
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 text-lg font-semibold">{t("insight")}</motion.p>
        ) : (
          <button type="button" disabled={key === 0 || running || !/[a-z]/i.test(message)} onClick={crack} className="v2-cta mt-4 w-full">{key === 0 ? t("turn") : t("crack")}</button>
        )}
      </div>
    </div>
  );
}

/** Packet travel per TLS stage, as positions along the wire (0 = browser, 100 = server). */
const TRAVEL = [[86, 14], [14, 86], [14, 86, 14, 50]];

/** Stage 2: the student is the browser and decides each step of the handshake. */
export function TlsSim({ onDone }: { onDone: () => void }) {
  const t = useTranslations("v2.tls");
  const tl = useTranslations("v2.lesson");
  const locale = useLocale() as keyof L;
  const [stage, setStage] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const step = TLS[stage]!;
  const right = pick === step.answer;
  const secure = stage === 2 && right;

  return (
    <div>
      <h1 className="text-2xl font-extrabold">{t("title")}</h1>
      <div dir="ltr" className="v2-glass relative mt-5 flex items-center justify-between p-4">
        {(["browser", "server"] as const).map((side) => (
          <div key={side} className={`relative z-10 grid w-20 place-items-center gap-1 rounded-2xl border-2 bg-surface py-3 text-xs font-semibold ${secure ? "border-accent" : "border-ruling"}`}>
            <svg viewBox="0 0 24 24" className="size-8 text-accent" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden>
              <path d={side === "browser" ? "M3 5h18v14H3zM3 9h18M6 7h.01" : "M5 3h14v7H5zM5 14h14v7H5zM8 6.5h.01M8 17.5h.01"} />
            </svg>
            <span dir="auto">{t(side)}</span>
          </div>
        ))}
        <div className="absolute inset-x-24 top-1/2 h-1 -translate-y-1/2 rounded-full bg-ink/15" aria-hidden>
          <motion.div className="h-full origin-left rounded-full bg-accent shadow-[0_0_12px_var(--accent)]" initial={false} animate={{ scaleX: (stage + (right ? 1 : 0)) / 3 }} transition={{ duration: 0.8 }} />
          <AnimatePresence>
            {right && (
              <motion.span key={stage} className="absolute -top-3.5 -ms-4 grid size-8 place-items-center rounded-xl bg-accent text-paper" initial={{ left: `${TRAVEL[stage]![0]}%` }} animate={{ left: TRAVEL[stage]!.map((p) => `${p}%`) }} exit={{ opacity: 0 }} transition={{ duration: stage === 2 ? 1.8 : 1.1, ease: "easeInOut" }}>
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <path d={["M6 3h9l4 4v14H6zM9 13l2 2 4-4", "M8 15a4 4 0 1 1 3.5-6H21v4h-3v2h-3v-2h-3.5A4 4 0 0 1 8 15z", "M8 11V8a4 4 0 0 1 8 0v3M6 11h12v9H6z"][stage]} />
                </svg>
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>
      <p className={`mt-3 text-center font-semibold ${secure ? "text-accent" : "text-pencil"}`} aria-live="polite">{secure ? t("secure") : t("open")}</p>

      <AnimatePresence mode="wait">
        <motion.div key={stage} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.22 }} className="mt-5">
          <p className="text-xs font-semibold text-accent">{t("stage", { n: stage + 1 })}: {step.title[locale]}</p>
          <h2 className="text-lg font-semibold">{step.ask[locale]}</h2>
          <div className="mt-3 grid gap-2.5">
            {step.options.map((o, i) => (
              <motion.button key={o.en} type="button" disabled={right} onClick={() => { setPick(i); if (stage === 2 && i === step.answer) onDone(); }} data-state={pick === i ? (right ? "right" : "wrong") : undefined} animate={pick === i && !right ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }} transition={{ duration: 0.4 }} className="v2-opt">
                {o[locale]}
              </motion.button>
            ))}
          </div>
          <div aria-live="polite">{pick !== null && <p className="mt-4">{right ? step.right[locale] : step.wrong[pick]![locale]}</p>}</div>
          {right && stage < 2 && <button type="button" className="v2-cta mt-4 w-full" onClick={() => { setPick(null); setStage(stage + 1); }}>{tl("next")}</button>}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/** Stage 3: pick two factors and see whether a stolen one is enough. */
export function MfaSim({ onDone }: { onDone: () => void }) {
  const t = useTranslations("v2.mfa");
  const locale = useLocale() as keyof L;
  const [picks, setPicks] = useState<string[]>([]);
  const [attacked, setAttacked] = useState(false);
  const chosen = picks.map((id) => FACTORS.find((f) => f.id === id)!);
  const holds = chosen.length === 2 && chosen[0]!.type !== chosen[1]!.type;
  const toggle = (id: string) => {
    setAttacked(false);
    setPicks((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id].slice(-2)));
  };

  return (
    <div>
      <h1 className="text-2xl font-extrabold">{t("title")}</h1>
      <p className="mt-1 text-pencil">{t("body")}</p>
      <motion.div className="v2-glass mt-5 flex items-center justify-center gap-3 p-5" animate={attacked ? { x: [0, -10, 10, -6, 6, 0] } : { x: 0 }} transition={{ duration: 0.5 }}>
        {[0, 1].map((slot) => {
          const f = chosen[slot];
          const broken = attacked && (slot === 0 || !holds);
          return (
            <motion.div key={slot} initial={false} animate={{ rotate: broken ? (slot ? 9 : -9) : 0, y: broken ? 10 : 0, opacity: broken ? 0.85 : 1 }} transition={{ delay: attacked ? 0.3 + slot * 0.35 : 0 }} className={`grid min-h-28 flex-1 place-content-center gap-2 rounded-2xl border-2 p-3 text-center font-semibold ${broken ? "border-margin text-margin" : f ? "border-accent bg-accent/15" : "border-dashed border-ink/25"}`}>
              <svg viewBox="0 0 24 24" className="mx-auto size-9" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" />
                {broken && <path d="M12 3l-2 6 4 3-3 9" />}
              </svg>
              <span>{f?.label[locale] ?? "؟"}</span>
            </motion.div>
          );
        })}
      </motion.div>
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {(["knowledge", "possession", "biometric"] as const).map((type) => (
          <fieldset key={type}>
            <legend className="mb-1.5 text-xs font-semibold text-pencil">{t(type)}</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-1">
              {FACTORS.filter((f) => f.type === type).map((f) => (
                <button key={f.id} type="button" aria-pressed={picks.includes(f.id)} onClick={() => toggle(f.id)} className="v2-opt">{f.label[locale]}</button>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <div aria-live="polite">
        {attacked ? (
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }} className={`mt-5 text-lg font-semibold ${holds ? "" : "text-margin"}`}>{holds ? t("safe") : t("same")}</motion.p>
        ) : (
          <button type="button" disabled={chosen.length < 2} onClick={() => { setAttacked(true); if (holds) onDone(); }} className="v2-cta mt-5 w-full">{t("attack")}</button>
        )}
      </div>
    </div>
  );
}
