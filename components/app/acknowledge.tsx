"use client";

import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";

export type AcknowledgeFeedback = (form: FormData) => Promise<{ ok: boolean }>;

/** "I've read it", with an optional reply. Without a server action (prototype) it only shows the result. */
export function Acknowledge({ feedbackId, seen, reply, acknowledge }: { feedbackId: string; seen: boolean; reply: string | null; acknowledge?: AcknowledgeFeedback }) {
  const t = useTranslations("follow.parent");
  const [state, setState] = useState({ seen, reply });
  const [text, setText] = useState("");
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();

  if (state.seen) {
    return (
      <motion.div initial={false} className="mt-6 border-t border-ink/10 pt-5" aria-live="polite">
        <p className="flex items-center gap-3 font-semibold text-accent">
          <motion.svg viewBox="0 0 24 24" className="size-8 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden initial={seen ? false : { scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }}>
            <path d="M5 13l4.5 4.5L19 7" />
          </motion.svg>
          {t("readDone")}
        </p>
        {state.reply && <p className="mt-3 whitespace-pre-line rounded-2xl bg-ink/6 p-4 text-base"><span className="block text-sm font-semibold text-pencil">{t("yourReply")}</span>{state.reply}</p>}
      </motion.div>
    );
  }

  const send = () =>
    start(async () => {
      setFailed(false);
      const form = new FormData();
      form.set("feedback_id", feedbackId);
      form.set("reply", text);
      const result = acknowledge ? await acknowledge(form).catch(() => ({ ok: false })) : { ok: true };
      if (result.ok) setState({ seen: true, reply: text.trim() || null });
      else setFailed(true);
    });

  return (
    <div className="mt-6 border-t border-ink/10 pt-5">
      <label htmlFor={`reply-${feedbackId}`} className="text-base font-semibold">{t("reply")}</label>
      <textarea id={`reply-${feedbackId}`} dir="auto" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} className="mt-1.5 block min-h-20 w-full rounded-2xl border-[1.5px] border-ink/15 bg-surface p-3" />
      <button type="button" disabled={pending} onClick={send} className="v2-cta mt-3 w-full">{t("read")}</button>
      {failed && <p role="alert" className="mt-3 font-semibold text-margin">{t("failed")}</p>}
    </div>
  );
}
