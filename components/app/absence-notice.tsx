"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Button, Input } from "@/components/ui";
import type { ActionResult } from "@/lib/action-result";
import { useToast } from "./toast";

export type AbsenceData = { timeZone: string; upcoming: string[]; notices: { startsAt: string; reason: string | null }[] };
export type AbsenceActions = Record<"notify" | "withdraw", (form: FormData) => Promise<ActionResult>>;

/** The parent says beforehand that the child will miss a class. Without actions (prototype) nothing leaves the page. */
export function AbsenceNotice({ studentId, name, data, actions }: { studentId: string; name: string; data: AbsenceData; actions?: AbsenceActions }) {
  const t = useTranslations("follow.absence");
  const format = useFormatter();
  const toast = useToast();
  const [notices, setNotices] = useState(data.notices);
  const [open, setOpen] = useState(false);
  const free = data.upcoming.filter((u) => !notices.some((n) => n.startsAt === u));
  const [choice, setChoice] = useState<string | null>(null);
  const picked = choice && free.includes(choice) ? choice : free[0];
  const [reason, setReason] = useState("");
  const [pending, start] = useTransition();
  const day = (iso: string) => format.dateTime(new Date(iso), { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: data.timeZone });

  const send = (kind: "notify" | "withdraw", startsAt: string) => start(async () => {
    const form = new FormData();
    form.set("student_id", studentId);
    form.set("starts_at", startsAt);
    form.set("reason", kind === "notify" ? reason : "");
    const { ok } = actions ? await actions[kind](form).catch(() => ({ ok: false })) : { ok: true };
    if (!ok) return toast({ text: t("failed"), tone: "error" });
    setNotices((all) => (kind === "notify" ? [...all, { startsAt, reason: reason.trim() || null }] : all.filter((n) => n.startsAt !== startsAt)));
    if (kind === "notify") { setOpen(false); setReason(""); }
    toast({ text: t(kind === "notify" ? "sent" : "withdrawn") });
  });

  return (
    <div className="mt-4 border-t border-ink/10 pt-2 text-base">
      <ul>
        {notices.map((n) => (
          <li key={n.startsAt} className="py-2">
            <p className="font-semibold">{t("notice", { date: day(n.startsAt) })}</p>
            {n.reason && <p className="text-pencil">{n.reason}</p>}
            <button type="button" disabled={pending} onClick={() => send("withdraw", n.startsAt)} className="min-h-11 underline underline-offset-4">{t("withdraw")}</button>
          </li>
        ))}
      </ul>
      {free.length > 0 && !open && <button type="button" aria-expanded={false} onClick={() => setOpen(true)} className="min-h-11 text-start font-semibold underline underline-offset-4">{t("open")}</button>}
      {open && picked && (
        <form aria-label={t("title", { name })} onSubmit={(e) => { e.preventDefault(); send("notify", picked); }} className="flex flex-col gap-4 pt-2">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 font-semibold">{t("which")}</legend>
            {free.map((u) => (
              <label key={u} className="v2-opt flex cursor-pointer items-center gap-3" data-state={picked === u ? "picked" : undefined}>
                <input type="radio" name={`absence-${studentId}`} checked={picked === u} onChange={() => setChoice(u)} className="size-5 shrink-0 accent-accent" />
                {day(u)}
              </label>
            ))}
          </fieldset>
          <label className="font-semibold">{t("reason")}<Input value={reason} onChange={(e) => setReason(e.target.value)} dir="auto" maxLength={300} className="mt-1" /></label>
          <Button type="submit" disabled={pending}>{t("send")}</Button>
        </form>
      )}
    </div>
  );
}
