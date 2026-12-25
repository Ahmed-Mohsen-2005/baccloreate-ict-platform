"use client";

import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Notice } from "@/components/ui";
import { Link } from "@/i18n/navigation";

export type TermCard = { id: string; en: string; ar: string | null; defEn: string | null; defAr: string | null };

/** Say it to yourself first, then turn the card. "Not yet" cards come round again before the set ends. */
export function Flashcards({ cards, rate, backHref }: { cards: TermCard[]; rate: (id: string, knew: boolean) => Promise<boolean>; backHref: string }) {
  const t = useTranslations("practice.cards");
  const [queue, setQueue] = useState(cards);
  const [open, setOpen] = useState(false);
  const [known, setKnown] = useState(0);
  const [failed, setFailed] = useState(false);
  const [first, setFirst] = useState<Set<string>>(new Set());
  const card = queue[0];
  const face = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  // The button just pressed is gone, so the keyboard and the screen reader move to what appeared.
  useEffect(() => { if (touched.current) face.current?.focus({ preventScroll: true }); }, [open, queue]);

  if (!card)
    return (
      <div className="mx-auto flex max-w-xl flex-col items-start gap-5 pt-6">
        <h1 className="text-3xl font-extrabold">{t("done", { count: cards.length })}</h1>
        <p className="text-lg">{t("doneBody")}</p>
        <Link href={backHref} className="v2-cta">{t("back")}</Link>
      </div>
    );

  const mark = (knew: boolean) => {
    touched.current = true;
    // Only the first look decides when the card returns; repeats in the same sitting are just practice.
    if (!first.has(card.id)) {
      setFirst((s) => new Set(s).add(card.id));
      void rate(card.id, knew).catch(() => false).then((ok) => setFailed(!ok));
    }
    setQueue(([, ...rest]) => (knew ? rest : [...rest, card]));
    if (knew) setKnown((n) => n + 1);
    setOpen(false);
  };

  return (
    <div data-solving className="mx-auto max-w-xl">
      <div className="mb-5 flex items-center justify-between gap-4">
        <Link href={backHref} className="inline-flex min-h-11 items-center underline underline-offset-4">{t("back")}</Link>
        <p className="text-pencil">{t("progress", { known, total: cards.length })}</p>
      </div>
      {failed && <div className="mb-4"><Notice tone="error">{t("notSaved")}</Notice></div>}
      <motion.div ref={face} tabIndex={-1} key={`${card.id}-${queue.length}`} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }} className="v2-glass flex min-h-80 outline-none flex-col justify-center gap-5 p-7 text-center">
        <h1 lang="en" dir="ltr" className="text-3xl font-extrabold sm:text-4xl">{card.en}</h1>
        <div>
          {open && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-3 border-t border-ink/10 pt-5 text-lg">
              {card.ar && <p lang="ar" dir="rtl" className="text-xl font-extrabold text-accent">{card.ar}</p>}
              {card.defEn && <p lang="en" dir="ltr">{card.defEn}</p>}
              {card.defAr && <p lang="ar" dir="rtl">{card.defAr}</p>}
            </motion.div>
          )}
        </div>
      </motion.div>
      {open ? (
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button type="button" onClick={() => mark(false)} className="v2-cta v2-ghost">{t("notYet")}</button>
          <button type="button" onClick={() => mark(true)} className="v2-cta">{t("knew")}</button>
        </div>
      ) : (
        <button type="button" onClick={() => { touched.current = true; setOpen(true); }} className="v2-cta mt-5 w-full">{t("turn")}</button>
      )}
    </div>
  );
}
