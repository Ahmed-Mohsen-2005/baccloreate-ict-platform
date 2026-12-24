import { useTranslations } from "next-intl";
import type { FeedbackAudience } from "@/lib/db/types";

export type FeedbackItem = {
  id: string;
  createdAt: string;
  audience: FeedbackAudience;
  strength: string | null;
  improve: string | null;
  home_action: string | null;
  understanding: number | null;
  participation: number | null;
  homework: number | null;
  receipts: { seenAt: string; reply: string | null }[];
  whatsapp: string[];
};

export const RATINGS = ["understanding", "participation", "homework"] as const;

/** Four steps, filled up to the rating, with the word next to it (never colour alone). */
function Rating({ label, value, word }: { label: string; value: number; word: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-pencil">{label}</dt>
      <dd className="font-semibold">
        <span className="my-1.5 flex gap-1" aria-hidden>
          {[1, 2, 3, 4].map((n) => (
            <span key={n} className={`h-2 flex-1 rounded-full ${n <= value ? "bg-accent" : "bg-ink/15"}`} />
          ))}
        </span>
        {word}
      </dd>
    </div>
  );
}

/** The three parts of a feedback note. The home action leads visually: it is the one thing to do. */
export function FeedbackBody({ item }: { item: FeedbackItem }) {
  const t = useTranslations("follow");
  const rated = RATINGS.filter((k) => item[k] !== null);
  return (
    <div className="flex flex-col gap-4">
      {rated.length > 0 && (
        <dl className="grid grid-cols-3 gap-4">
          {rated.map((k) => (
            <Rating key={k} label={t(`rating.${k}`)} value={item[k]!} word={t(`rating.${String(item[k]) as "1" | "2" | "3" | "4"}`)} />
          ))}
        </dl>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {(["strength", "improve"] as const).map((k) =>
          item[k] ? (
            <div key={k}>
              <p className="text-sm font-semibold text-pencil">{t(`part.${k}`)}</p>
              <p className="whitespace-pre-line text-lg">{item[k]}</p>
            </div>
          ) : null,
        )}
      </div>
      {item.home_action && (
        <div className="rounded-2xl bg-accent/15 p-4">
          <p className="text-sm font-semibold text-accent">{t("part.home_action")}</p>
          <p className="whitespace-pre-line text-lg font-semibold">{item.home_action}</p>
        </div>
      )}
    </div>
  );
}
