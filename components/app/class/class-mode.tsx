"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import type { AttendanceStatus } from "@/lib/db/types";
import { useToast } from "../toast";
import { CheckinPanel } from "./checkin-panel";
import { LivePanel } from "./live-panel";
import { LessonPanel } from "./lesson-panel";
import { QuickNote } from "./quick-note";
import { Roster } from "./roster";
import type { ClassActions, ClassData, Mark, RosterStudent } from "./types";

const TABS = ["roster", "checkin", "live", "lesson"] as const;
const REFRESH_MS = 8000;
const EMPTY: Mark = { status: null, method: null };

/**
 * The whole class on one screen: who is here, the check-in code, the lesson and its files, and quick notes.
 * A phone shows one part at a time; a laptop shows them side by side. Without `actions` (the public
 * prototype) everything works the same but nothing leaves the page.
 */
export function ClassMode({ data, actions }: { data: ClassData; actions?: ClassActions }) {
  const t = useTranslations("teacher.attendance");
  const tc = useTranslations("common");
  const format = useFormatter();
  const toast = useToast();
  const [tab, setTab] = useState<(typeof TABS)[number]>("roster");
  const [rows, setRows] = useState<RosterStudent[]>(data.students);
  const [noteFor, setNoteFor] = useState<RosterStudent | null>(null);
  const [lessonId, setLessonId] = useState(data.lessonId);
  const [checkinOpen, setCheckinOpen] = useState(false);

  // What the server last confirmed, and how many saves are still on their way for each student.
  const confirmed = useRef(new Map<string, Mark>(data.students.map((s) => [s.id, { status: s.status, method: s.method }])));
  const saving = useRef(new Map<string, number>());

  const apply = useCallback((ids: string[], mark: (id: string) => Mark) => {
    const set = new Set(ids);
    setRows((r) => r.map((s) => (set.has(s.id) ? { ...s, ...mark(s.id) } : s)));
  }, []);

  /** Shows the change at once, then keeps it or puts back only these students if the save fails. */
  const save = async (ids: string[], mark: Mark, send: () => Promise<{ ok: boolean }>): Promise<boolean> => {
    apply(ids, () => mark);
    for (const id of ids) saving.current.set(id, (saving.current.get(id) ?? 0) + 1);
    const { ok } = await send().catch(() => ({ ok: false }));
    const idle: string[] = [];
    for (const id of ids) {
      if (ok) confirmed.current.set(id, mark);
      const left = (saving.current.get(id) ?? 1) - 1;
      saving.current.set(id, left);
      if (left === 0) idle.push(id);
    }
    if (!ok) {
      apply(idle, (id) => confirmed.current.get(id) ?? EMPTY);
      toast({ text: t("saveFailed"), tone: "error" });
    }
    return ok;
  };

  const done = async () => ({ ok: true });
  const clear = (ids: string[]) => save(ids, EMPTY, () => (actions ? actions.clear(data.id, ids) : done()));
  const mark = (student: RosterStudent, status: AttendanceStatus) =>
    student.status === status
      ? clear([student.id]) // a second tap takes a wrong mark back
      : save([student.id], { status, method: "tap" }, () => (actions ? actions.mark(data.id, student.id, status) : done()));

  const markRest = async () => {
    const ids = rows.filter((r) => !r.status).map((r) => r.id);
    const ok = await save(ids, { status: "present", method: "tap" }, () => (actions ? actions.markAllPresent(data.id) : done()));
    if (ok) toast({ text: t("restMarked", { count: ids.length }), action: { label: t("undo"), run: () => void clear(ids) } });
  };

  // While the code is showing, students check in on their own phones: bring their marks in.
  useEffect(() => {
    if (!checkinOpen || !actions) return;
    const timer = setInterval(async () => {
      if (document.hidden) return;
      const fresh = await actions.marks(data.id).catch(() => null);
      if (!fresh) return; // keep what is on screen; the next round tries again
      const by = new Map(fresh.map((m) => [m.studentId, m]));
      const ids = [...confirmed.current.keys()].filter((id) => !saving.current.get(id));
      for (const id of ids) confirmed.current.set(id, { status: by.get(id)?.status ?? null, method: by.get(id)?.method ?? null });
      apply(ids, (id) => confirmed.current.get(id) ?? EMPTY);
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [checkinOpen, actions, data.id, apply]);

  const here = rows.filter((r) => r.status === "present" || r.status === "late").length;
  const time = (iso: string) => format.dateTime(new Date(iso), { hour: "numeric", minute: "2-digit", timeZone: data.timeZone });
  const shown = (name: (typeof TABS)[number]) => (tab === name ? "" : "max-lg:hidden");

  return (
    <>
      <header className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold sm:text-3xl">{data.group}</h1>
          <p className="mt-1 text-pencil">
            {format.dateTime(new Date(data.startsAt), { weekday: "long", day: "numeric", month: "long", timeZone: data.timeZone })}
            <span className="block">{t("timeRange", { from: time(data.startsAt), to: time(data.endsAt) })}</span>
          </p>
        </div>
        <p className="shrink-0 text-end" aria-live="polite">
          <bdi dir="ltr" className="block font-display text-4xl font-extrabold leading-none text-accent">{here}/{rows.length}</bdi>
          <span className="text-sm text-pencil">{t("here")}</span>
        </p>
      </header>
      {data.meetUrl && <a href={data.meetUrl} target="_blank" rel="noopener noreferrer" className="v2-cta v2-ghost mt-4 max-sm:w-full">{t("openMeet")}</a>}

      <div role="group" aria-label={t("parts")} className="sticky top-2 z-10 mt-5 grid grid-cols-4 gap-1 rounded-2xl border border-ink/10 bg-surface p-1 lg:hidden">
        {TABS.map((k) => (
          <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className="min-h-11 rounded-xl px-1 max-[359px]:text-sm font-semibold aria-pressed:bg-accent aria-pressed:text-paper">
            {t(`tabs.${k}`)}
          </button>
        ))}
      </div>

      <div className="mt-5 grid items-start gap-x-10 gap-y-8 lg:mt-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className={shown("roster")}>
          <Roster students={rows} onMark={(s, v) => void mark(s, v)} onRest={() => void markRest()} onNote={setNoteFor} />
        </div>
        <div className={`grid gap-8 ${tab === "roster" ? "max-lg:hidden" : ""}`}>
          <div className={shown("checkin")}><CheckinPanel sessionId={data.id} checkinUrl={data.checkinUrl} actions={actions} onRunning={setCheckinOpen} /></div>
          <div className={shown("live")}><LivePanel data={data} lessonId={lessonId} actions={actions?.live} /></div>
          <div className={shown("lesson")}><LessonPanel data={data} actions={actions} onChange={setLessonId} /></div>
        </div>
      </div>

      <QuickNote
        key={noteFor?.id ?? "none"}
        student={noteFor}
        save={actions?.note}
        onClose={() => setNoteFor(null)}
        onSaved={(s) => {
          setRows((r) => r.map((x) => (x.id === s.id ? { ...x, noted: true } : x)));
          setNoteFor(null);
          toast({ text: actions ? t("noteSaved", { name: s.name }) : tc("demoNotSaved") });
        }}
      />
    </>
  );
}
