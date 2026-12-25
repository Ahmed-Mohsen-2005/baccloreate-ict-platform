import { useFormatter, useTranslations } from "next-intl";

export type SharedAnswer = { id: string; question: string; answer: string };
export type MyQuestion = { id: string; body: string; lesson: string | null; at: string; answer: string | null; unseen: boolean };

/** Questions from the grade, published by the teacher without names. */
export function SharedAnswers({ items }: { items: SharedAnswer[] }) {
  const t = useTranslations("ask");
  if (items.length === 0) return <p className="mt-1 text-pencil">{t("sharedEmpty")}</p>;
  return (
    <div className="mt-2 divide-y divide-ink/10 border-y border-ink/10">
      {items.map((q) => (
        <details key={q.id}>
          <summary dir="auto" className="min-h-12 cursor-pointer py-3 text-start font-semibold">{q.question}</summary>
          <p dir="auto" className="whitespace-pre-line pb-4 text-start">{q.answer}</p>
        </details>
      ))}
    </div>
  );
}

/** The student's own questions, newest first, each with its answer or its state. */
export function MyQuestions({ items }: { items: MyQuestion[] }) {
  const t = useTranslations("ask");
  const format = useFormatter();
  if (items.length === 0) return <p className="mt-1 text-pencil">{t("none")}</p>;
  return (
    <ol className="mt-3 flex flex-col gap-5">
      {items.map((q) => (
        <li key={q.id}>
          <p className="flex flex-wrap justify-between gap-x-4 text-sm text-pencil">
            <span>{q.lesson}</span>
            <time dateTime={q.at}>{format.dateTime(new Date(q.at), { day: "numeric", month: "long", timeZone: "Africa/Cairo" })}</time>
          </p>
          <p dir="auto" className="whitespace-pre-line text-start text-lg font-semibold">{q.body}</p>
          {q.answer ? (
            <div className={`mt-2 rounded-3xl rounded-ss-lg p-4 ${q.unseen ? "border-2 border-accent bg-accent/12" : "bg-ink/6"}`}>
              <p className="text-sm font-semibold text-accent">{t("answer")}</p>
              <p dir="auto" className="whitespace-pre-line text-start">{q.answer}</p>
            </div>
          ) : (
            <p className="mt-1 text-pencil">{t("waiting")}</p>
          )}
        </li>
      ))}
    </ol>
  );
}
