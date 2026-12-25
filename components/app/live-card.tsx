"use client";

import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState, useTransition } from "react";
import { Button, Textarea } from "@/components/ui";
import type { LiveKind } from "@/lib/db/types";

/** What app.my_live returns (migration 13). `answer` is only filled after the teacher closes the round. */
export type MyLive = { id: string; kind: LiveKind; prompt: string | null; options: string[]; open: boolean; answer: number | null; mine: { choice: number | null; text: string | null } | null };
export type LiveCardActions = {
  load: () => Promise<{ ok: true; round: MyLive | null } | { ok: false }>;
  answer: (round: string, choice: number | null, text: string | null) => Promise<{ ok: boolean }>;
};
const REFRESH_MS = 5000;

/** The question the teacher has open right now. It appears by itself, and the answer can change until the round closes. */
export function LiveCard({ actions }: { actions: LiveCardActions }) {
  const t = useTranslations("live");
  const [round, setRound] = useState<MyLive | null>(null);
  const [offline, setOffline] = useState(false);
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState("");
  const [pending, start] = useTransition();

  const refresh = useCallback(async () => {
    const res = await actions.load().catch(() => ({ ok: false as const }));
    setOffline(!res.ok);
    if (!res.ok) return;
    setRound((old) => {
      if (old?.id !== res.round?.id) { setText(res.round?.mine?.text ?? ""); setFailed(false); }
      return res.round;
    });
  }, [actions]);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const timer = setInterval(() => { if (!document.hidden) void refresh(); }, REFRESH_MS);
    return () => { clearTimeout(first); clearInterval(timer); };
  }, [refresh]);

  const send = (choice: number | null, words: string | null) => start(async () => {
    if (!round) return;
    const { ok } = await actions.answer(round.id, choice, words).catch(() => ({ ok: false }));
    setFailed(!ok);
    if (ok) setRound({ ...round, mine: { choice, text: words } });
    else await refresh(); // it may have closed a moment ago
  });

  if (!round) return <p className="mt-2 text-pencil">{t(offline ? "offline" : "idle")}</p>;
  const labels = round.kind === "pulse" ? (["clear", "half", "lost"] as const).map((k) => t(`pulse.${k}`)) : round.options;
  const mine = round.mine;
  const judged = !round.open && round.answer !== null;

  return (
    <div data-solving={round.open || undefined} className="mt-3">
      <p dir="auto" className="whitespace-pre-line text-start text-xl font-semibold">{round.prompt ?? t("pulsePrompt")}</p>
      {round.kind === "exit" ? (
        round.open ? (
          <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) send(null, text.trim()); }} className="mt-4 flex flex-col gap-3">
            <Textarea dir="auto" aria-label={t("yourAnswer")} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} />
            <Button type="submit" disabled={pending || !text.trim() || text.trim() === mine?.text}>{t(mine ? "resend" : "send")}</Button>
          </form>
        ) : mine?.text && <p dir="auto" className="mt-3 whitespace-pre-line rounded-2xl bg-ink/6 p-4 text-start">{mine.text}</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-2.5">
          {labels.map((label, i) => (
            <li key={i}>
              <button type="button" disabled={pending || !round.open} aria-pressed={mine?.choice === i} onClick={() => send(i, null)}
                data-state={judged ? (round.answer === i ? "right" : mine?.choice === i ? "wrong" : undefined) : mine?.choice === i ? "picked" : undefined} className="v2-opt text-lg">
                <bdi>{label}</bdi>
                {judged && round.answer === i && <span className="block text-sm text-accent">{t("right")}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p aria-live="polite" className={`mt-3 ${failed ? "font-semibold text-margin" : "text-pencil"}`}>
        {failed ? t("answerFailed") : offline ? t("offline") : round.open ? (mine ? t("saved") : "") : judged ? t(mine === null ? "closedNoAnswer" : mine.choice === round.answer ? "correct" : "wrong") : t("closed")}
      </p>
    </div>
  );
}
