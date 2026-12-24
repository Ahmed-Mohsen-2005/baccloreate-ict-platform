import { useFormatter, useTranslations } from "next-intl";

/** Seven days, filled by the number of questions answered. Private: the student and their family see it, nobody is compared. */
export function PracticeWeekStrip({ week }: { week: { day: string; answered: number }[] }) {
  const t = useTranslations("practice.week");
  const format = useFormatter();
  return (
    <ol className="grid grid-cols-7 items-end gap-1.5">
      {week.map((d) => {
        const date = new Date(`${d.day}T12:00:00Z`);
        return (
          <li key={d.day} className="flex min-w-0 flex-col items-center gap-1 text-center">
            <span aria-hidden className="flex h-16 w-full max-w-10 items-end overflow-hidden rounded-xl bg-ink/8"><span className="block w-full rounded-xl bg-accent" style={{ height: `${Math.min(100, d.answered * 10)}%` }} /></span>
            <span aria-hidden className="text-sm text-pencil">{format.dateTime(date, { weekday: "short", timeZone: "Africa/Cairo" })}</span>
            <span className="sr-only">{format.dateTime(date, { weekday: "long", timeZone: "Africa/Cairo" })}: {t("answered", { count: d.answered })}</span>
          </li>
        );
      })}
    </ol>
  );
}
