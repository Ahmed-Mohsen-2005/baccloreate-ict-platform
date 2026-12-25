import { useFormatter, useTranslations } from "next-intl";
import { LessonCode } from "@/components/lesson-code";
import { UnitObject } from "@/components/unit-object";
import { Link } from "@/i18n/navigation";
import { domainClass, type Domain } from "@/lib/db/domain";
import type { AttendanceStatus } from "@/lib/db/types";
import { FeedbackBody, type FeedbackItem } from "./feedback-card";
import { NextTask } from "@/components/practice/next-task";
import type { StudentTask } from "@/lib/student-task";
import { Signal } from "./signal";

export type StudentHomeData = {
  greeting: string;
  group: string;
  marks: AttendanceStatus[];
  next: { startsAt: string; timeZone: string; joinUrl: string | null } | null;
  checkinOpen: boolean;
  lesson: { id: string; code: string; title: string; domain: Domain } | null;
  feedback: FeedbackItem | null;
  task?: StudentTask | null;
  /** Answers from the teacher that the student has not read yet. */
  answers?: number;
};

/** What do I do now? The class first, then the latest lesson, then how I am doing. */
export function StudentHome({ data, children }: { data: StudentHomeData; children?: React.ReactNode }) {
  const t = useTranslations("follow.student");
  const ts = useTranslations("student");
  const format = useFormatter();
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-10">
      <div className="flex min-w-0 flex-col gap-6">
        <header>
          <h1 className="text-3xl font-extrabold sm:text-4xl">{data.greeting}</h1>
          <p className="mt-1 text-lg text-pencil">{data.group}</p>
        </header>

        {(data.answers ?? 0) > 0 && (
          <Link href="/s/ask" className="flex min-h-14 items-center rounded-3xl border-2 border-accent px-5 py-3 text-lg font-semibold no-underline hover:bg-accent/8">{t("answered", { count: data.answers ?? 0 })}</Link>
        )}
        {data.task && <NextTask task={data.task} />}

        <section className="v2-glass p-6" aria-labelledby="next-title">
          <h2 id="next-title" className="text-pencil">{t("next")}</h2>
          {data.next ? (
            <p className="font-display text-2xl font-extrabold sm:text-3xl">
              {format.dateTime(new Date(data.next.startsAt), { weekday: "long", hour: "numeric", minute: "2-digit", timeZone: data.next.timeZone })}
            </p>
          ) : (
            <p className="text-lg">{t("noClass")}</p>
          )}
          <div className="mt-4 flex flex-wrap gap-3 empty:hidden">
            {data.checkinOpen && <Link href="/s/checkin" className="v2-cta w-full sm:w-auto sm:flex-1">{ts("checkinButton")}</Link>}
            {data.next?.joinUrl && <a href={data.next.joinUrl} target="_blank" rel="noopener noreferrer" className={`v2-cta w-full sm:w-auto sm:flex-1 ${data.checkinOpen ? "v2-ghost" : ""}`}>{ts("joinMeet")}</a>}
          </div>
        </section>

        {data.lesson && (
          <section className={`${domainClass(data.lesson.domain)} v2-glass tile grid items-center gap-5 p-6 sm:grid-cols-[10rem_minmax(0,1fr)]`} aria-labelledby="lesson-title">
            <div className="w-32 text-accent sm:w-full"><UnitObject domain={data.lesson.domain} /></div>
            <div>
              <h2 id="lesson-title" className="text-pencil">{t("lastLesson")}</h2>
              <p className="flex flex-wrap items-center gap-x-4 text-xl font-semibold"><LessonCode code={data.lesson.code} size="xl" />{data.lesson.title}</p>
              <Link href={`/s/lessons/${data.lesson.id}`} className="v2-cta mt-4">{t("openLesson")}</Link>
            </div>
          </section>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <Link href="/s/ask" className="v2-cta v2-ghost">{t("ask")}</Link>
          <Link href="/s/map" className="v2-cta v2-ghost">{t("openMap")}</Link>
        </div>
        {children}
      </div>

      <div className="flex min-w-0 flex-col gap-8">
        <section aria-labelledby="signal-title">
          <h2 id="signal-title" className="text-lg font-extrabold">{t("signal")}</h2>
          <Signal marks={data.marks} className="mt-2 w-full" />
        </section>
        {data.feedback && (
          <section aria-labelledby="fb-title" className="v2-glass p-6">
            <h2 id="fb-title" className="mb-4 text-lg font-extrabold">{t("title")}</h2>
            <FeedbackBody item={data.feedback} />
          </section>
        )}
      </div>
    </div>
  );
}
