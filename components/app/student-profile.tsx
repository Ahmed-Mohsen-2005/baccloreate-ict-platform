import { CopyMessage } from "@/components/app/copy-message";
import { useFormatter, useTranslations } from "next-intl";
import type { AttendanceStatus } from "@/lib/db/types";
import { SIGNAL_LENGTH, attendanceRate, type Reason } from "@/lib/follow-up";
import { FeedbackBody, type FeedbackItem } from "./feedback-card";
import { FeedbackComposer, type SaveFeedback } from "./feedback-composer";
import { Signal } from "./signal";
import { ReasonText } from "./teacher-dashboard";

export type ProfileData = {
  id: string;
  name: string;
  subtitle: string;
  marks: AttendanceStatus[];
  reasons: Reason[];
  parentLinks: string[];
  feedback: FeedbackItem[];
};

/** Everything a teacher needs before talking to a parent: the signal, the reasons, the notes, and a place to write. */
export function StudentProfile({ data, save, children }: { data: ProfileData; save?: SaveFeedback; children?: React.ReactNode }) {
  const t = useTranslations("follow");
  const format = useFormatter();
  const rate = attendanceRate(data.marks.slice(-SIGNAL_LENGTH));
  return (
    <div className="flex flex-col gap-8">
      <header className="grid items-end gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div>
          <h1 className="text-3xl font-extrabold sm:text-4xl">{data.name}</h1>
          <p className="mt-1 text-lg text-pencil">{data.subtitle}</p>
          <ul className="mt-3">
            {data.reasons.length === 0 && data.marks.length > 0 && <li className="font-semibold text-accent">{t("profile.steady")}</li>}
            {data.reasons.map((r) => (
              <li key={r.kind} className={r.kind === "noFeedback" ? "text-pencil" : "font-semibold text-margin"}><ReasonText reason={r} /></li>
            ))}
          </ul>
          {data.parentLinks.map((href) => (
            <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="v2-cta v2-ghost me-2 mt-4">{t("profile.call")}</a>
          ))}
        </div>
        <div>
          <Signal marks={data.marks} />
          <p className="mt-1 text-pencil">{rate === null ? t("signal.empty") : t("profile.rate", { percent: Math.round(rate * 100) })}</p>
        </div>
      </header>

      <FeedbackComposer studentId={data.id} save={save} />

      <section aria-labelledby="history-title">
        <h2 id="history-title" className="text-xl font-extrabold">{t("history.title")}</h2>
        {data.feedback.length === 0 && <p className="mt-1 text-pencil">{t("history.empty")}</p>}
        <ol className="mt-4 flex flex-col gap-5">
          {data.feedback.map((f) => {
            const seen = f.receipts[0];
            return (
              <li key={f.id} className="v2-glass p-5">
                <p className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4">
                  <time dateTime={f.createdAt} className="font-display text-lg font-extrabold">{format.dateTime(new Date(f.createdAt), { day: "numeric", month: "long", timeZone: "Africa/Cairo" })}</time>
                  <span className="text-sm text-pencil">{t(`audience.${f.audience}`)}</span>
                </p>
                <FeedbackBody item={f} />
                {f.audience !== "private" && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-4">
                    <p className={seen ? "font-semibold text-accent" : "text-pencil"}>
                      {seen ? t("history.seen", { date: format.dateTime(new Date(seen.seenAt), { day: "numeric", month: "long", timeZone: "Africa/Cairo" }) }) : t("history.unseen")}
                    </p>
                    {f.whatsapp.map((href) => (
                      <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{t("history.whatsapp")}</a>
                    ))}
                    {f.whatsapp[0] && <CopyMessage href={f.whatsapp[0]} />}
                  </div>
                )}
                {f.receipts.filter((r) => r.reply).map((r) => (
                  <div key={r.seenAt} className="mt-3 rounded-2xl bg-ink/6 p-4">
                    <p className="text-sm font-semibold text-pencil">{t("history.reply")}</p>
                    <p className="whitespace-pre-line">{r.reply}</p>
                  </div>
                ))}
              </li>
            );
          })}
        </ol>
      </section>
      {children}
    </div>
  );
}
