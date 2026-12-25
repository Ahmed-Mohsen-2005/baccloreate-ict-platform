"use client";

import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import type { FeedbackAudience } from "@/lib/db/types";
import { RATINGS } from "./feedback-card";

export type FeedbackResult = { ok: true } | { ok: false; reason: "empty" | "failed" };
export type SaveFeedback = (form: FormData) => Promise<FeedbackResult>;

const PARTS = ["strength", "improve", "home_action"] as const;
const AUDIENCES: FeedbackAudience[] = ["parent", "family", "private"];
const BLANK = { strength: "", improve: "", home_action: "" };

/** Fast to fill between two classes: tap ratings, tap a ready phrase, edit, save. */
export function FeedbackComposer({ studentId, save }: { studentId: string; save?: SaveFeedback }) {
  const t = useTranslations("follow");
  const [text, setText] = useState(BLANK);
  const [ratings, setRatings] = useState<Partial<Record<(typeof RATINGS)[number], number>>>({});
  const [audience, setAudience] = useState<FeedbackAudience>("parent");
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();

  const submit = () => {
    if (!PARTS.some((p) => text[p].trim())) return setMessage({ tone: "error", text: t("compose.emptyError") });
    if (!save) return setMessage({ tone: "ok", text: t("compose.demo") });
    const form = new FormData();
    form.set("student_id", studentId);
    form.set("audience", audience);
    for (const p of PARTS) form.set(p, text[p]);
    for (const r of RATINGS) if (ratings[r]) form.set(r, String(ratings[r]));
    start(async () => {
      const result = await save(form).catch((): FeedbackResult => ({ ok: false, reason: "failed" }));
      if (!result.ok) return setMessage({ tone: "error", text: t(result.reason === "empty" ? "compose.emptyError" : "compose.failed") });
      setText(BLANK);
      setRatings({});
      setMessage({ tone: "ok", text: t(audience === "private" ? "compose.savedPrivate" : "compose.saved") });
    });
  };

  return (
    <section aria-labelledby="compose-title" className="v2-glass p-5 sm:p-7">
      <h2 id="compose-title" className="text-xl font-extrabold">{t("compose.title")}</h2>
      <p className="text-pencil">{t("compose.intro")}</p>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {RATINGS.map((r) => (
          <fieldset key={r}>
            <legend className="mb-1.5 font-semibold">{t(`rating.${r}`)}</legend>
            <div className="grid grid-cols-4 gap-1 rounded-2xl bg-ink/6 p-1 md:grid-cols-2">
              {([1, 2, 3, 4] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={ratings[r] === n}
                  onClick={() => setRatings((v) => ({ ...v, [r]: v[r] === n ? undefined : n }))}
                  className="relative isolate min-h-11 rounded-xl px-1 text-xs font-semibold leading-tight aria-pressed:text-paper"
                >
                  {ratings[r] === n && <motion.span layoutId={`rate-${r}`} className="absolute inset-0 -z-10 rounded-xl bg-accent" />}
                  {t(`rating.${n}`)}
                </button>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        {PARTS.map((p) => (
          <div key={p} className="flex flex-col">
            <label htmlFor={`fb-${p}`} className="font-semibold">{t(`part.${p}`)}</label>
            <textarea id={`fb-${p}`} dir="auto" value={text[p]} maxLength={500} onChange={(e) => { setMessage(null); setText((v) => ({ ...v, [p]: e.target.value })); }} className="mt-1.5 min-h-28 rounded-2xl border-[1.5px] border-ink/15 bg-surface p-3" />
            <ul aria-label={t("compose.pick")} className="mt-2 flex flex-wrap gap-1.5">
              {(t.raw(`compose.quick.${p}`) as string[]).map((q) => (
                <li key={q}>
                  <button type="button" onClick={() => setText((v) => ({ ...v, [p]: v[p].includes(q) ? v[p] : v[p].trim() ? `${v[p].trim()}\n${q}` : q }))} className="min-h-11 rounded-full bg-accent/12 px-3.5 text-start text-sm font-semibold hover:bg-accent/25">
                    {q}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <fieldset className="mt-6">
        <legend className="mb-1.5 font-semibold">{t("compose.audience")}</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {AUDIENCES.map((a) => (
            <button key={a} type="button" aria-pressed={audience === a} onClick={() => setAudience(a)} className="v2-opt">{t(`audience.${a}`)}</button>
          ))}
        </div>
      </fieldset>

      <button type="button" onClick={submit} disabled={pending} className="v2-cta mt-5 w-full sm:w-auto">{pending ? t("compose.saving") : t("compose.save")}</button>
      <div aria-live="polite">
        <AnimatePresence>
          {message && (
            <motion.p key={message.text} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={`mt-4 font-semibold ${message.tone === "error" ? "text-margin" : "text-accent"}`}>
              {message.text}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
