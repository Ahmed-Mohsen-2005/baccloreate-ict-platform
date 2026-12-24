"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Select } from "@/components/ui";
import { setSessionLesson } from "./actions";

/** Which lesson this class covered. It becomes "latest lesson" on the students' home and map. */
export function LessonPicker({ sessionId, value, units }: { sessionId: string; value: string | null; units: { id: string; title: string; lessons: { id: string; title: string }[] }[] }) {
  const t = useTranslations("teacher.attendance");
  const [current, setCurrent] = useState(value ?? "");
  const [status, setStatus] = useState<"saved" | "failed" | null>(null);
  const [pending, start] = useTransition();

  const change = (next: string) => {
    const previous = current;
    setCurrent(next);
    setStatus(null);
    start(async () => {
      const { ok } = await setSessionLesson(sessionId, next || null).catch(() => ({ ok: false }));
      if (!ok) setCurrent(previous);
      setStatus(ok ? "saved" : "failed");
    });
  };

  return (
    <div className="max-w-xl">
      <label htmlFor="session-lesson" className="mb-1.5 block font-semibold">{t("lesson")}</label>
      <Select id="session-lesson" value={current} disabled={pending} onChange={(e) => change(e.target.value)}>
        <option value="">{t("lessonNone")}</option>
        {units.map((u) => (
          <optgroup key={u.id} label={u.title}>
            {u.lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
          </optgroup>
        ))}
      </Select>
      <p aria-live="polite" className={`mt-1 text-sm ${status === "failed" ? "font-semibold text-margin" : "text-pencil"}`}>
        {status === "failed" ? t("saveFailed") : status === "saved" ? t("lessonSaved") : t("lessonHint")}
      </p>
    </div>
  );
}
