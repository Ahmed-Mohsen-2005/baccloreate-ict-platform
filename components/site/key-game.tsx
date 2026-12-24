"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { shiftWord } from "@/lib/journey";

/** Optional game on Cybersecurity units: find the key that makes a lesson title readable. The titles are also listed in full above. */
export function KeyGame({ titles, lang }: { titles: string[]; lang: "ar" | "en" }) {
  const t = useTranslations("unitPage.game");
  const size = lang === "ar" ? 28 : 26;
  const [round, setRound] = useState(0);
  const [key, setKey] = useState(0);
  const title = titles[round % titles.length] ?? "";
  const secret = 4 + ((round * 5 + title.length) % (size - 8));
  const solved = key === secret;
  const shown = solved ? title : shiftWord(shiftWord(title, secret), -key);

  return (
    <section aria-labelledby="game-title" className="v2-glass mt-10 p-5 sm:p-8">
      <h2 id="game-title" className="text-xl font-extrabold">{t("title")}</h2>
      <p className="mt-1 text-pencil">{t("body")}</p>
      <p lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} aria-live="polite" className={`mt-5 min-h-20 font-display text-xl font-extrabold sm:text-2xl ${solved ? "text-accent" : ""}`}>{shown}</p>
      <label htmlFor="game-key" className="mt-2 flex justify-between font-semibold"><span>{t("key")}</span><span className="font-display text-xl font-extrabold">{key}</span></label>
      <input id="game-key" type="range" min={0} max={size - 1} value={key} disabled={solved} onChange={(e) => setKey(Number(e.target.value))} className="h-11 w-full accent-accent" />
      {solved && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="font-semibold">{t("solved", { key: secret, total: size - 1 })}</p>
          <button type="button" className="v2-cta v2-ghost" onClick={() => { setRound(round + 1); setKey(0); }}>{t("again")}</button>
        </div>
      )}
    </section>
  );
}
