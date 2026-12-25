"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { CopyMessage } from "@/components/app/copy-message";
import { useToast } from "@/components/app/toast";
import { Term } from "@/components/term";
import { Button, Textarea, buttonClass } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import type { ActionResult } from "@/lib/action-result";
import { tidy } from "@/lib/questions";
import type { ReportFacts, ReportText } from "@/lib/weekly-report";

export type ReportCardData = {
  id: string; studentId: string; name: string; group: string | null; facts: ReportFacts; text: ReportText;
  sentAt: string | null; opened: boolean; seen: boolean; reply: string | null; preview: string | null;
  links: { phone: string; href: string }[];
};
const PARTS = [["strength", "strength"], ["improve", "improve"], ["homeAction", "home_action"]] as const;

/** The numbers, the draft in words, and one tap to the parent. Unsaved words can never be left out of what is sent. */
export function ReportCard({ data, save, markSent }: {
  data: ReportCardData;
  save: (input: ReportText & { id: string }) => Promise<ActionResult>;
  markSent: (id: string) => Promise<ActionResult>;
}) {
  const t = useTranslations("teacher.reports");
  const tf = useTranslations("follow.part");
  const tc = useTranslations("common");
  const format = useFormatter();
  const toast = useToast();
  const [saved, setSaved] = useState(data.text);
  const [text, setText] = useState(data.text);
  const [editing, setEditing] = useState(false);
  const [sentAt, setSentAt] = useState(data.sentAt);
  const [pending, start] = useTransition();
  const dirty = PARTS.some(([k]) => text[k] !== saved[k]);
  const present = data.facts.marks.filter((m) => m !== "absent").length;
  const days = data.facts.week.filter((d) => d.answered > 0).length;
  const status = data.seen ? "seen" : data.opened ? "opened" : sentAt ? "sent" : "draft";

  const store = () => start(async () => {
    const { ok } = await save({ id: data.id, ...text }).catch(() => ({ ok: false }));
    if (ok) { setSaved(text); setEditing(false); }
    toast(ok ? { text: tc("saved") } : { text: tc("notSaved"), tone: "error" });
  });
  const sent = () => {
    setSentAt(new Date().toISOString());
    void markSent(data.id).catch(() => ({ ok: false })).then(({ ok }) => {
      if (ok) return;
      setSentAt(data.sentAt);
      toast({ text: tc("notSaved"), tone: "error" });
    });
  };

  return (
    <article aria-labelledby={`report-${data.id}`} className="v2-glass p-5">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id={`report-${data.id}`} className="text-xl font-extrabold">{data.name}</h2>
        <p className={status === "seen" || status === "opened" ? "font-semibold text-accent" : "text-pencil"}>
          {t(`status.${status}`, { date: sentAt ? format.dateTime(new Date(sentAt), { day: "numeric", month: "long", timeZone: "Africa/Cairo" }) : "" })}
        </p>
      </header>
      <ul className="mt-1 flex flex-wrap gap-x-5 text-pencil">
        {data.group && <li>{data.group}</li>}
        <li>{data.facts.marks.length ? t("classes", { present, total: data.facts.marks.length }) : t("noClasses")}</li>
        <li>{t("practiceDays", { days })}</li>
        {data.facts.results.map((r, i) => <li key={i}><bdi>{r.title}</bdi> <bdi dir="ltr" className="font-semibold text-ink">{tidy(r.score)}/{tidy(r.max)}</bdi></li>)}
      </ul>

      {editing ? (
        <div className="mt-4 flex flex-col gap-3">
          {PARTS.map(([k, label]) => (
            <label key={k} className="font-semibold">
              {tf(label)}
              <Textarea dir="auto" maxLength={500} rows={2} value={text[k]} onChange={(e) => setText((x) => ({ ...x, [k]: e.target.value }))} className="mt-1 min-h-20! font-normal" />
            </label>
          ))}
        </div>
      ) : (
        <dl className="mt-4 flex flex-col gap-2">
          {PARTS.map(([k, label]) => (text[k] || k === "strength") && (
            <div key={k} className="sm:grid sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-3">
              <dt className="text-sm font-semibold text-pencil sm:pt-0.5">{tf(label)}</dt>
              <dd dir="auto" className={`text-start ${text[k] ? "" : "text-margin"}`}>{text[k] || t("strengthHint")}</dd>
            </div>
          ))}
        </dl>
      )}
      {data.reply && <p className="mt-4 whitespace-pre-line rounded-2xl bg-ink/6 p-4"><span className="block text-sm font-semibold text-pencil">{t("reply")}</span>{data.reply}</p>}

      <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-2">
        {dirty ? (
          <>
            <Button type="button" disabled={pending} onClick={store}>{pending ? tc("loading") : t("save")}</Button>
            <span className="text-pencil">{t("saveFirst")}</span>
          </>
        ) : (
          <>
            {data.links.map((l) => (
              <a key={l.phone} href={l.href} target="_blank" rel="noopener noreferrer" onClick={sent} className={buttonClass(sentAt ? "secondary" : "primary")}>
                {data.links.length > 1 ? t.rich("sendTo", { phone: () => <Term>{l.phone}</Term> }) : t(sentAt ? "sendAgain" : "send")}
              </a>
            ))}
            {data.links[0] && <CopyMessage href={data.links[0].href} />}
            {data.links.length === 0 && <p>{t("noParent")} <Link href={`/t/students/${data.studentId}`} className="font-semibold underline underline-offset-4">{t("addParent")}</Link></p>}
            <Button type="button" variant="quiet" aria-expanded={editing} onClick={() => setEditing(!editing)}>{editing ? tc("close") : t("edit")}</Button>
            {data.preview && <a href={data.preview} target="_blank" rel="noopener" className={buttonClass("quiet")}>{t("preview")}</a>}
          </>
        )}
      </div>
    </article>
  );
}
