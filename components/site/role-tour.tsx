"use client";

import { useState } from "react";
import { Link } from "@/i18n/navigation";

export type RolePanel = { key: string; tab: string; title: string; points: string[]; note: string; href: string; cta: string; screen: React.ReactNode };

/** The app's own screens with invented people, one role at a time. The screen is inert: the points beside it say the same in words. */
export function RoleTour({ panels, label }: { panels: RolePanel[]; label: string }) {
  const [active, setActive] = useState(0);
  const move = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : e.key === "ArrowLeft" || e.key === "ArrowRight" ? ((e.key === "ArrowRight") === (document.dir !== "rtl") ? 1 : -1) : 0;
    if (!step) return;
    e.preventDefault();
    const next = (active + step + panels.length) % panels.length;
    setActive(next);
    e.currentTarget.querySelectorAll<HTMLButtonElement>("[role=tab]")[next]?.focus();
  };
  return (
    <>
      <div role="tablist" aria-label={label} onKeyDown={move} className="mt-5 flex w-full rounded-[18px] bg-ink/7 p-1 sm:w-fit">
        {panels.map((p, i) => (
          <button key={p.key} type="button" role="tab" id={`tab-${p.key}`} aria-controls={`panel-${p.key}`} aria-selected={i === active} tabIndex={i === active ? 0 : -1} onClick={() => setActive(i)}
            className="min-h-12 flex-1 rounded-[14px] px-5 font-semibold transition-colors aria-selected:bg-accent aria-selected:text-paper sm:flex-none sm:px-8">
            {p.tab}
          </button>
        ))}
      </div>
      {panels.map((p, i) => (
        <div key={p.key} role="tabpanel" id={`panel-${p.key}`} aria-labelledby={`tab-${p.key}`} hidden={i !== active} className="mt-6">
          <div className="grid items-start gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
            <div>
              <h3 className="text-xl font-extrabold">{p.title}</h3>
              <ul className="mt-3 flex flex-col gap-2.5">
                {p.points.map((point) => (
                  <li key={point} className="flex gap-3">
                    <svg viewBox="0 0 24 24" className="mt-1 size-5 shrink-0 text-accent" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 13l4.5 4.5L19 7" /></svg>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <Link href={p.href} className="mt-3 inline-flex min-h-11 items-center font-semibold underline decoration-accent decoration-2 underline-offset-8">{p.cta}</Link>
            </div>
            <figure className="min-w-0">
              <div className="role-frame" inert><div>{p.screen}</div></div>
              <figcaption className="mt-2 text-sm text-pencil">{p.note}</figcaption>
            </figure>
          </div>
        </div>
      ))}
    </>
  );
}
