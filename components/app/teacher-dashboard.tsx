import { useFormatter, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { AttendanceStatus } from "@/lib/db/types";
import type { Reason } from "@/lib/follow-up";
import { Signal } from "./signal";

export type DashboardData = {
  attention: { id: string; name: string; group: string | null; marks: AttendanceStatus[]; reasons: Reason[] }[];
  sessions: { id: string; group: string; startsAt: string; timeZone: string; present: number; total: number }[];
  groups: { id: string; name: string; rate: number | null }[];
  replies: { id: string; studentId: string; student: string; text: string; at: string }[];
  todo: { href: string; text: string }[];
};

export function ReasonText({ reason }: { reason: Reason }) {
  const t = useTranslations("follow.reason");
  if (reason.kind === "absentStreak") return t("absentStreak", { count: reason.count });
  if (reason.kind === "lowAttendance") return t("lowAttendance", { percent: reason.percent });
  return reason.days === null ? t("neverFeedback") : t("noFeedback", { days: reason.days });
}

/** One question: who needs me today? Everything else on the screen is the working day around it. */
export function TeacherDashboard({ data, studentHref, sessionHref }: { data: DashboardData; studentHref: string; sessionHref: string }) {
  const t = useTranslations("follow.teacher");
  const format = useFormatter();
  // In the prototype every row opens the one sample profile; in the app the id is appended.
  const student = (id: string) => (studentHref.endsWith("/") ? `${studentHref}${id}` : studentHref);
  const session = (id: string) => (sessionHref.endsWith("/") ? `${sessionHref}${id}` : sessionHref);

  return (
    <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <h1 className="text-3xl font-extrabold sm:text-4xl">{t("title")}</h1>
        <p className="mt-1 text-lg text-pencil">{data.attention.length ? t("attention", { count: data.attention.length }) : t("calm")}</p>

        {data.attention.length > 0 && (
          <ul className="v2-glass mt-6 divide-y divide-ink/8 overflow-hidden">
            {data.attention.map((s) => (
              <li key={s.id}>
                <Link href={student(s.id)} className="grid items-center gap-x-5 gap-y-1 px-5 py-4 no-underline hover:bg-accent/8 sm:grid-cols-[minmax(0,1fr)_11rem]">
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-baseline gap-x-3">
                      <span className="font-display text-lg font-extrabold">{s.name}</span>
                      {s.group && <span className="text-sm text-pencil">{s.group}</span>}
                    </span>
                    {s.reasons.map((r) => (
                      <span key={r.kind} className={`block ${r.kind === "noFeedback" ? "text-pencil" : "font-semibold text-margin"}`}>
                        <ReasonText reason={r} />
                      </span>
                    ))}
                  </span>
                  <Signal marks={s.marks} className="w-44 sm:w-full" />
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link href={studentHref.endsWith("/") ? "/t/students" : studentHref} className="mt-4 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          {t("showAll")}
        </Link>
      </div>

      <div className="grid min-w-0 content-start gap-8 sm:grid-cols-2 lg:grid-cols-1">
        <section aria-labelledby="d-sessions" className="v2-glass p-5">
          <h2 id="d-sessions" className="text-lg font-extrabold">{t("sessions")}</h2>
          {data.sessions.length === 0 && <p className="mt-2 text-pencil">{t("noSessions")}</p>}
          <ul className="mt-3 flex flex-col gap-5">
            {data.sessions.map((s) => (
              <li key={s.id}>
                <p className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold">{s.group}</span>
                  <time dateTime={s.startsAt} className="whitespace-nowrap font-display text-xl font-extrabold">
                    {format.dateTime(new Date(s.startsAt), { hour: "numeric", minute: "2-digit", timeZone: s.timeZone })}
                  </time>
                </p>
                <p className="text-pencil">{t("attendance", { present: s.present, total: s.total })}</p>
                <Link href={session(s.id)} className="v2-cta mt-3 w-full">{t("take")}</Link>
              </li>
            ))}
          </ul>
        </section>

        {data.todo.length > 0 && (
          <section aria-labelledby="d-todo">
            <h2 id="d-todo" className="text-lg font-extrabold">{t("todo")}</h2>
            <ul className="mt-1">
              {data.todo.map((i) => (
                <li key={i.href}><Link href={i.href} className="flex min-h-11 items-center underline underline-offset-4">{i.text}</Link></li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="d-groups">
          <h2 id="d-groups" className="text-lg font-extrabold">{t("groups")}</h2>
          <p className="text-sm text-pencil">{t("groupsNote")}</p>
          <ul className="mt-3 flex flex-col gap-3">
            {data.groups.map((g) => (
              <li key={g.id}>
                <p className="flex justify-between gap-3">
                  <span className="font-semibold">{g.name}</span>
                  <span className={g.rate === null ? "text-pencil" : "font-display font-extrabold"}>{g.rate === null ? t("noData") : format.number(g.rate, { style: "percent" })}</span>
                </p>
                <span className="mt-1 block h-2 overflow-hidden rounded-full bg-ink/12" aria-hidden>
                  <span className={`block h-full rounded-full ${g.rate !== null && g.rate < 0.7 ? "bg-margin" : "bg-accent"}`} style={{ width: `${Math.round((g.rate ?? 0) * 100)}%` }} />
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="d-replies">
          <h2 id="d-replies" className="text-lg font-extrabold">{t("replies")}</h2>
          {data.replies.length === 0 && <p className="mt-1 text-pencil">{t("noReplies")}</p>}
          <ul className="mt-2 flex flex-col gap-3">
            {data.replies.map((r) => (
              <li key={r.id}>
                <Link href={student(r.studentId)} className="block rounded-2xl bg-ink/6 p-4 no-underline hover:bg-accent/12">
                  <span className="flex justify-between gap-3 text-sm text-pencil">
                    <span className="font-semibold">{r.student}</span>
                    <time dateTime={r.at}>{format.dateTime(new Date(r.at), { day: "numeric", month: "short", timeZone: "Africa/Cairo" })}</time>
                  </span>
                  <span className="mt-1 block whitespace-pre-line">{r.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
