import { useFormatter, useTranslations } from "next-intl";
import { PracticeWeekStrip } from "@/components/practice/week";
import type { Gender } from "@/lib/db/types";
import { tidy } from "@/lib/questions";
import { addDays, isQuiet, type ReportFacts } from "@/lib/weekly-report";
import { Acknowledge, type AcknowledgeFeedback } from "./acknowledge";
import { FeedbackBody } from "./feedback-card";
import { Signal } from "./signal";

export type WeeklyReportData = {
  /** First name only: the page opens without a sign-in. */
  student: string;
  gender: Gender | null;
  week: string;
  facts: ReportFacts;
  strength: string | null;
  improve: string | null;
  homeAction: string | null;
  seen: boolean;
  reply: string | null;
};

/** A parent's fifteen seconds: one sentence, one thing to do at home, then the numbers behind it. */
export function WeeklyReport({ report, id, acknowledge }: { report: WeeklyReportData; id: string; acknowledge?: AcknowledgeFeedback }) {
  const t = useTranslations("follow.report");
  const format = useFormatter();
  const { facts } = report;
  const total = facts.marks.length;
  const present = facts.marks.filter((m) => m !== "absent").length;
  const headline = total === 0 ? "quiet" : present === total ? "all" : present === 0 ? "none" : "some";
  const day = (iso: string) => format.dateTime(new Date(`${iso}T12:00:00Z`), { day: "numeric", month: "long", timeZone: "Africa/Cairo" });

  return (
    <article className="mx-auto max-w-2xl text-lg">
      <p className="text-pencil">{t("range", { from: day(report.week), to: day(addDays(report.week, 6)) })}</p>
      <h1 className="mt-1 text-balance text-3xl font-extrabold leading-tight sm:text-4xl">{t(`headline.${headline}`, { name: report.student, gender: report.gender ?? "m", present, total })}</h1>
      {isQuiet(facts) && <p className="mt-2 text-pencil">{t("quiet")}</p>}

      {(report.strength || report.improve || report.homeAction) && (
        <div className="v2-glass mt-6 p-6">
          <FeedbackBody item={{ id, createdAt: report.week, audience: "parent", strength: report.strength, improve: report.improve, home_action: report.homeAction, understanding: null, participation: null, homework: null, receipts: [], whatsapp: [] }} />
        </div>
      )}

      {(facts.results.length > 0 || facts.missed.length > 0) && (
        <section aria-labelledby="r-results" className="mt-8">
          <h2 id="r-results" className="text-xl font-extrabold">{t("results")}</h2>
          <ul className="divide-y divide-ink/10">
            {facts.results.map((r, i) => (
              <li key={`${i}-${r.title}`} className="flex items-center justify-between gap-4 py-3"><bdi className="min-w-0 font-semibold">{r.title}</bdi><bdi dir="ltr" className="shrink-0 font-display text-2xl font-extrabold tabular-nums">{tidy(r.score)} / {tidy(r.max)}</bdi></li>
            ))}
            {facts.missed.map((title, i) => (
              <li key={`${i}-${title}`} className="flex items-center justify-between gap-4 py-3"><bdi className="min-w-0 font-semibold">{title}</bdi><span className="shrink-0 font-semibold text-margin">{t("missed")}</span></li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-8 grid gap-8 sm:grid-cols-2">
        <section aria-labelledby="r-signal">
          <h2 id="r-signal" className="text-xl font-extrabold">{t("last8")}</h2>
          <Signal marks={facts.recent} className="mt-3 w-full" />
        </section>
        {facts.week.length === 7 && (
          <section aria-labelledby="r-practice">
            <h2 id="r-practice" className="mb-3 text-xl font-extrabold">{t("practice")}</h2>
            <PracticeWeekStrip week={facts.week} />
          </section>
        )}
      </div>

      <Acknowledge feedbackId={id} seen={report.seen} reply={report.reply} acknowledge={acknowledge} />
    </article>
  );
}
