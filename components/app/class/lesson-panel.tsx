"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Select } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { useToast } from "../toast";
import type { ClassActions, ClassData } from "./types";

/** Which lesson this class covered (students see it as the latest lesson), with its files one tap away. */
export function LessonPanel({ data, actions, onChange }: { data: ClassData; actions?: ClassActions; onChange: (lessonId: string | null) => void }) {
  const t = useTranslations("teacher.attendance");
  const tk = useTranslations("materials.kind");
  const toast = useToast();
  const [current, setCurrent] = useState(data.lessonId ?? "");
  const [pending, start] = useTransition();
  const files = data.materials.filter((m) => m.lessonId === current);

  const change = (next: string) => {
    const previous = current;
    setCurrent(next);
    start(async () => {
      const { ok } = actions ? await actions.setLesson(data.id, next || null).catch(() => ({ ok: false })) : { ok: true };
      if (ok) onChange(next || null);
      else setCurrent(previous);
      toast(ok ? { text: t("lessonSaved") } : { text: t("saveFailed"), tone: "error" });
    });
  };

  return (
    <section aria-labelledby="lesson-title" className="v2-glass p-5">
      <h2 id="lesson-title" className="text-lg font-extrabold"><label htmlFor="session-lesson">{t("lesson")}</label></h2>
      <Select id="session-lesson" value={current} disabled={pending} onChange={(e) => change(e.target.value)} className="mt-2" aria-describedby="lesson-hint">
        <option value="">{t("lessonNone")}</option>
        {data.units.map((u) => (
          <optgroup key={u.id} label={u.title}>
            {u.lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
          </optgroup>
        ))}
      </Select>
      <p id="lesson-hint" className="mt-1 text-sm text-pencil">{t("lessonHint")}</p>

      {current && (
        <>
          <h3 className="mt-5 font-extrabold">{t("files")}</h3>
          {files.length === 0 && <p className="text-pencil">{t("noFiles")}</p>}
          <ul className="mt-1 divide-y divide-ink/8">
            {files.map((m) => (
              <li key={m.id}>
                {m.kind === "note" ? (
                  <details>
                    <summary className="min-h-12 cursor-pointer py-2.5 font-semibold">{m.title}</summary>
                    <p className="whitespace-pre-line pb-3">{m.body}</p>
                  </details>
                ) : (
                  <a href={actions ? `/api/materials/${m.id}` : undefined} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center justify-between gap-3 py-2">
                    <span className="font-semibold">{m.title}</span>
                    <span className="shrink-0 text-sm text-pencil">{tk(m.kind)}</span>
                  </a>
                )}
              </li>
            ))}
          </ul>
          {actions && <Link href={{ pathname: "/t/materials", query: { lesson: current } }} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{t("addFile")}</Link>}
        </>
      )}
    </section>
  );
}
