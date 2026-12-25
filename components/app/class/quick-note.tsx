"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Notice, Textarea } from "@/components/ui";
import type { FeedbackAudience } from "@/lib/db/types";
import type { FeedbackResult, SaveFeedback } from "../feedback-composer";
import type { RosterStudent } from "./types";

const PARTS = ["strength", "improve", "home_action"] as const;

/** A note between two sentences of explanation: what kind, a ready phrase or your own words, who sees it, save. */
export function QuickNote({ student, save, onClose, onSaved }: { student: RosterStudent | null; save?: SaveFeedback; onClose: () => void; onSaved: (student: RosterStudent) => void }) {
  const t = useTranslations("follow");
  const ta = useTranslations("teacher.attendance");
  const tc = useTranslations("common");
  const [part, setPart] = useState<(typeof PARTS)[number]>("strength");
  const [texts, setTexts] = useState({ strength: "", improve: "", home_action: "" });
  const text = texts[part];
  const setText = (value: string) => setTexts((all) => ({ ...all, [part]: value }));
  const written = PARTS.some((p) => texts[p].trim());
  const [audience, setAudience] = useState<FeedbackAudience>("parent");
  const [error, setError] = useState<"empty" | "failed" | null>(null);
  const [pending, start] = useTransition();
  if (!student) return null;

  const submit = () => {
    if (!written) return setError("empty");
    const form = new FormData();
    form.set("student_id", student.id);
    form.set("audience", audience);
    for (const p of PARTS) form.set(p, texts[p]);
    start(async () => {
      const result: FeedbackResult = save ? await save(form).catch(() => ({ ok: false as const, reason: "failed" as const })) : { ok: true };
      if (result.ok) onSaved(student);
      else setError(result.reason);
    });
  };

  return (
    <Dialog.Root open onOpenChange={(o) => !o && !pending && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
        <Dialog.Content aria-describedby={undefined} onInteractOutside={(e) => written && e.preventDefault()} className="v2-sheet v2-panel domain-cipher">
          <Dialog.Title className="text-xl font-extrabold">{ta("noteOn", { name: student.name })}</Dialog.Title>
          <div role="group" aria-label={ta("noteKind")} className="mt-4 grid grid-cols-3 gap-1 rounded-2xl bg-ink/6 p-1">
            {PARTS.map((p) => (
              <button key={p} type="button" aria-pressed={part === p} onClick={() => setPart(p)} className="min-h-11 rounded-xl px-1 text-sm font-semibold leading-tight aria-pressed:bg-accent aria-pressed:text-paper">{t(`part.${p}`)}{texts[p].trim() && <span className="ms-1 inline-block size-2 rounded-full bg-current"><span className="sr-only">{ta("noteWritten")}</span></span>}</button>
            ))}
          </div>
          <ul aria-label={t("compose.pick")} className="mt-3 flex flex-wrap gap-2">
            {(t.raw(`compose.quick.${part}`) as string[]).map((q) => (
              <li key={q}><button type="button" onClick={() => { setText(q); setError(null); }} className="min-h-11 rounded-full bg-accent/12 px-4 text-start text-sm font-semibold hover:bg-accent/25">{q}</button></li>
            ))}
          </ul>
          <Textarea dir="auto" aria-label={ta("noteText")} placeholder={ta("noteText")} maxLength={500} value={text} onChange={(e) => { setText(e.target.value); setError(null); }} className="mt-3 min-h-20" />
          <div role="group" aria-label={t("compose.audience")} className="mt-3 grid grid-cols-3 gap-2">
            {(["parent", "family", "private"] as const).map((a) => (
              <button key={a} type="button" aria-pressed={audience === a} onClick={() => setAudience(a)} className="min-h-12 rounded-2xl border-[1.5px] border-ink/15 px-1.5 text-sm font-semibold leading-tight aria-pressed:border-accent aria-pressed:bg-accent/15">{t(`audience.${a}`)}</button>
            ))}
          </div>
          {error && <div className="mt-3"><Notice tone="error">{t(error === "empty" ? "compose.emptyError" : "compose.failed")}</Notice></div>}
          <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
            <button type="button" onClick={submit} disabled={pending} className="v2-cta">{pending ? t("compose.saving") : ta("noteSave")}</button>
            <button type="button" onClick={onClose} disabled={pending} className="v2-cta v2-ghost">{tc("cancel")}</button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
