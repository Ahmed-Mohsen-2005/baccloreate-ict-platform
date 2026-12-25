"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui";
import type { AttendanceStatus } from "@/lib/db/types";
import type { RosterStudent } from "./types";

const OPTIONS: AttendanceStatus[] = ["present", "late", "absent"];
const TONE: Record<AttendanceStatus, string> = {
  present: "aria-pressed:bg-accent aria-pressed:text-paper",
  late: "aria-pressed:bg-[#8a5300] aria-pressed:text-white",
  absent: "aria-pressed:bg-margin aria-pressed:text-paper",
};

/** One line per student: tap the name to write a note, tap a state to mark it. */
export function Roster({ students, onMark, onRest, onNote }: {
  students: RosterStudent[];
  onMark: (student: RosterStudent, status: AttendanceStatus) => void;
  onRest: () => void;
  onNote: (student: RosterStudent) => void;
}) {
  const t = useTranslations("teacher.attendance");
  if (students.length === 0) return <p className="text-pencil">{t("emptyGroup")}</p>;
  const left = students.filter((s) => !s.status).length;
  const count = (status: AttendanceStatus) => students.filter((s) => s.status === status).length;

  return (
    <section aria-labelledby="roster-title">
      <h2 id="roster-title" className="sr-only">{t("roster")}</h2>
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-3">
        <p>
          <span className="font-semibold">{left > 0 ? t("left", { count: left }) : t("allMarked")}</span>
          <span className="block text-sm text-pencil">{t("counts", { present: count("present"), late: count("late"), absent: count("absent") })}</span>
        </p>
        {left > 0 && <Button type="button" onClick={onRest}>{left === students.length ? t("allPresent") : t("restPresent")}</Button>}
      </div>
      <ul className="v2-glass mt-3 divide-y divide-ink/8 overflow-hidden">
        {students.map((s) => (
          <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1 pe-2">
            <button type="button" onClick={() => onNote(s)} aria-label={t("noteOn", { name: s.name })} className="min-h-14 py-2 ps-4 text-start hover:bg-accent/8">
              <span className="block font-semibold leading-snug">{s.name}</span>
              <span className={`block text-xs ${s.noted ? "font-semibold text-accent" : "text-pencil"}`}>
                {s.noted ? t("noted") : s.method === "code" || s.method === "qr" ? t("selfMarked") : t("addNote")}
              </span>
              {s.excused !== undefined && <span className="mt-0.5 block text-sm font-semibold text-margin">{s.excused ? t("excusedReason", { reason: s.excused }) : t("excused")}</span>}
            </button>
            <span role="group" aria-label={s.name} className="flex gap-1">
              {OPTIONS.map((o) => (
                <button key={o} type="button" aria-pressed={s.status === o} onClick={() => onMark(s, o)} className={`min-h-12 min-w-13 rounded-[var(--radius-chip)] bg-ink/6 px-1.5 text-sm font-semibold sm:min-w-18 ${TONE[o]}`}>
                  {t(o)}
                </button>
              ))}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-pencil">{t("rosterHint")}</p>
    </section>
  );
}
