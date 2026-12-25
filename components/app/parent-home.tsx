import { useFormatter, useTranslations } from "next-intl";
import type { AttendanceStatus } from "@/lib/db/types";
import { SIGNAL_LENGTH } from "@/lib/follow-up";
import { AbsenceNotice, type AbsenceActions, type AbsenceData } from "./absence-notice";
import { Acknowledge, type AcknowledgeFeedback } from "./acknowledge";
import { FeedbackBody, type FeedbackItem } from "./feedback-card";
import { ChildPractice, type ChildPracticeData } from "@/components/practice/child-practice";
import { Signal } from "./signal";

export type ChildData = {
  id: string;
  name: string;
  group: string | null;
  marks: AttendanceStatus[];
  next: { startsAt: string; timeZone: string } | null;
  feedback: FeedbackItem[];
  consent?: React.ReactNode;
  practice?: ChildPracticeData;
  absence?: AbsenceData;
};

/** Written for someone who has never used a web app: one child, one sentence, one thing to do. */
export function ParentHome({ kids, contactHref, acknowledge, absenceActions, children }: { kids: ChildData[]; contactHref: string | null; acknowledge?: AcknowledgeFeedback; absenceActions?: AbsenceActions; children?: React.ReactNode }) {
  const t = useTranslations("follow.parent");
  const tf = useTranslations("follow");
  const format = useFormatter();
  const day = (iso: string) => format.dateTime(new Date(iso), { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Cairo" });

  return (
    <div className="mx-auto max-w-5xl text-lg">
      <h1 className="text-3xl font-extrabold sm:text-4xl">{t("hello")}</h1>
      {kids.map((kid) => {
        const recent = kid.marks.slice(-SIGNAL_LENGTH);
        const [latest, ...older] = kid.feedback;
        const receipt = latest?.receipts[0];
        return (
          <section key={kid.id} aria-labelledby={`kid-${kid.id}`} className="mt-7 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
            <div className="flex min-w-0 flex-col gap-5">
              {kid.consent}
              <div className="v2-glass p-6">
                <h2 id={`kid-${kid.id}`} className="text-2xl font-extrabold">{kid.name}</h2>
                {kid.group && <p className="text-pencil">{kid.group}</p>}
                <Signal marks={kid.marks} className="mt-5 w-full" />
                <p className="mt-2 font-semibold">
                  {recent.length ? t("attended", { present: recent.filter((m) => m !== "absent").length, total: recent.length }) : tf("signal.empty")}
                </p>
                <ul className="mt-2 flex gap-5 text-sm text-pencil">
                  {(["present", "late", "absent"] as const).map((k) => (
                    <li key={k} className="flex items-center gap-1.5">
                      <svg viewBox="0 0 24 24" className="size-5" fill="none" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" stroke={k === "absent" ? "var(--margin)" : "var(--accent)"} aria-hidden>
                        <path d={k === "absent" ? "M7 7l10 10M17 7L7 17" : k === "late" ? "M2 18h5l4-7 5 9 2-2h4" : "M2 18h5L11 3l5 18 2-3h4"} />
                      </svg>
                      {tf(`signal.${k}`)}
                    </li>
                  ))}
                </ul>
                {kid.next && (
                  <p className="mt-5 border-t border-ink/10 pt-4">
                    <span className="block text-pencil">{t("next")}</span>
                    <span className="font-semibold">{format.dateTime(new Date(kid.next.startsAt), { weekday: "long", hour: "numeric", minute: "2-digit", timeZone: kid.next.timeZone })}</span>
                  </p>
                )}
                {kid.absence && <AbsenceNotice studentId={kid.id} name={kid.name} data={kid.absence} actions={absenceActions} />}
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-5">
              <div className="v2-glass p-6">
                <h3 className="text-xl font-extrabold">{t("latest")}</h3>
                {!latest && <p className="mt-2 text-pencil">{t("none")}</p>}
                {latest && (
                  <>
                    <p className="mb-5 text-pencil">{t("on", { date: day(latest.createdAt) })}</p>
                    <FeedbackBody item={latest} />
                    <Acknowledge key={latest.id} feedbackId={latest.id} seen={Boolean(receipt)} reply={receipt?.reply ?? null} acknowledge={acknowledge} />
                  </>
                )}
              </div>
              {kid.practice && <ChildPractice data={kid.practice} />}
              {older.length > 0 && (
                <details>
                  <summary className="min-h-11 cursor-pointer py-2 font-semibold underline underline-offset-4">{t("older")}</summary>
                  <ol className="mt-3 flex flex-col gap-4">
                    {older.map((f) => (
                      <li key={f.id} className="rounded-3xl bg-ink/5 p-5">
                        <p className="mb-4 font-semibold">{day(f.createdAt)}</p>
                        <FeedbackBody item={f} />
                      </li>
                    ))}
                  </ol>
                </details>
              )}
            </div>
          </section>
        );
      })}
      {contactHref && <a href={contactHref} target="_blank" rel="noopener noreferrer" className="v2-cta mt-8 w-full sm:w-auto">{t("contact")}</a>}
      {children}
    </div>
  );
}
