"use client";

import { MotionConfig, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { BrandMark } from "@/components/brand-mark";
import { LanguageSwitch } from "@/components/language-switch";
import { Link, usePathname } from "@/i18n/navigation";
import { resetDemo } from "./progress";

const ICONS = {
  today: "M4 12h4l3-7 4 14 2-7h3",
  map: "M6 20c0-5 12-4 12-9S6 9 6 4",
  lesson: "M8 11V8a4 4 0 0 1 8 0v3M6 11h12v9H6z",
} as const;

export function Shell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("v2");
  const path = usePathname();
  const inLesson = path.endsWith("/lesson");
  const tabs = [
    { key: "today", href: "/demo" },
    { key: "map", href: "/demo/map" },
    { key: "lesson", href: "/demo/lesson" },
  ] as const;

  return (
    <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 320, damping: 32 }}>
      <div className="v2 domain-cipher">
        <div className="v2-ambient" aria-hidden />
        {!inLesson && (
          <header className="mx-auto flex max-w-5xl items-center gap-3 px-5 pt-4 text-xs">
            <BrandMark className="size-6" />
            <span className="text-pencil">{t("preview")}</span>
            <span className="ms-auto flex items-center gap-4">
              <button type="button" onClick={resetDemo} className="min-h-11 underline underline-offset-4">
                {t("reset")}
              </button>
              <LanguageSwitch />
            </span>
          </header>
        )}
        <main id="main">{children}</main>
        {!inLesson && (
          <nav aria-label={t("nav.label")} className="v2-glass fixed inset-x-0 bottom-4 z-30 mx-auto flex w-[min(22rem,calc(100%-2rem))] p-1.5">
            {tabs.map((tab) => {
              const active = path === tab.href;
              return (
                <Link key={tab.key} href={tab.href} aria-current={active ? "page" : undefined} className="relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold no-underline">
                  {active && <motion.span layoutId="tab" className="absolute inset-0 rounded-[18px] bg-accent/20" />}
                  <svg viewBox="0 0 24 24" className={`relative size-6 ${active ? "text-accent" : "text-pencil"}`} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d={ICONS[tab.key]} />
                  </svg>
                  <span className="relative">{t(`nav.${tab.key}`)}</span>
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </MotionConfig>
  );
}
