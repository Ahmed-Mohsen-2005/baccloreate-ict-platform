"use client";

import "@/styles/v2.css";
import * as Dialog from "@radix-ui/react-dialog";
import { MotionConfig, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { BrandMark } from "@/components/brand-mark";
import { Link, usePathname } from "@/i18n/navigation";
import { ICONS, type IconName } from "./icons";

export type ShellItem = { href: string; label: string; icon: IconName };

function Icon({ name, className = "size-6" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICONS[name]} />
    </svg>
  );
}

/**
 * One frame for every role.
 *   phone  : top bar + bottom bar (first four places, the rest under "More")
 *   tablet : icon rail at the start edge
 *   laptop : full sidebar
 * With fewer than two places (parents) there is nothing to navigate, so only the top bar shows.
 */
export function AppShell({ brand, items, controls, banner, children }: { brand: string; items: ShellItem[]; controls: React.ReactNode; banner?: React.ReactNode; children: React.ReactNode }) {
  const t = useTranslations("app.nav");
  const path = usePathname();
  const [sheet, setSheet] = useState<"more" | "account" | null>(null);
  const root = items[0]?.href;
  const isActive = (href: string) => (href === root ? path === href : path === href || path.startsWith(`${href}/`));
  const hasNav = items.length > 1;
  const bottom = items.length > 5 ? items.slice(0, 4) : items;
  const overflow = items.length > 5;
  const close = () => setSheet(null);

  const accountButton = (className: string) => (
    <button type="button" onClick={() => setSheet("account")} className={className}>
      <Icon name="account" />
      <span>{t("account")}</span>
    </button>
  );

  return (
    <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 320, damping: 32 }}>
      <div className={`v2 domain-cipher ${hasNav ? "md:ps-24 lg:ps-68" : ""}`}>
        <div className="v2-ambient" aria-hidden />

        {hasNav && (
          <aside className="v2-side">
            <Link href="/" className="flex min-h-14 items-center justify-center gap-3 px-2 font-display text-lg font-extrabold leading-tight no-underline lg:justify-start">
              <BrandMark className="size-7 shrink-0" />
              <span className="hidden lg:inline">{brand}</span>
            </Link>
            <nav aria-label={t("label")} className="mt-2 min-h-0 flex-1 overflow-y-auto">
              <ul className="flex flex-col gap-1">
                {items.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} aria-current={isActive(item.href) ? "page" : undefined} className="v2-side-link">
                      {isActive(item.href) && <motion.span layoutId="side" className="absolute inset-0 -z-10 rounded-2xl bg-accent/20" />}
                      <Icon name={item.icon} />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            {accountButton("v2-side-link mt-2 w-full")}
          </aside>
        )}

        <header className={`flex items-center justify-between gap-3 px-5 pt-3 ${hasNav ? "md:hidden" : "mx-auto max-w-5xl"}`}>
          <Link href="/" className="flex min-h-11 items-center gap-2.5 font-display text-lg font-extrabold leading-tight no-underline">
            <BrandMark className="size-6 shrink-0" />
            {brand}
          </Link>
          <button type="button" onClick={() => setSheet("account")} aria-label={t("account")} className="grid size-11 shrink-0 place-items-center rounded-full bg-ink/8">
            <Icon name="account" />
          </button>
        </header>

        {banner}
        <main id="main" className={`mx-auto w-full max-w-6xl px-5 pt-5 md:px-8 md:pt-8 ${hasNav ? "pb-32 md:pb-14" : "pb-14"}`}>
          {children}
        </main>

        {hasNav && (
          <nav aria-label={t("label")} className="v2-glass v2-bottom md:hidden">
            {bottom.map((item) => {
              const active = isActive(item.href);
              return (
                <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`v2-bottom-link ${active ? "text-ink" : "text-pencil"}`}>
                  {active && <motion.span layoutId="bottom" className="absolute inset-0 -z-10 rounded-[18px] bg-accent/20" />}
                  <Icon name={item.icon} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            {overflow && (
              <button type="button" onClick={() => setSheet("more")} className="v2-bottom-link text-pencil">
                <Icon name="more" />
                <span>{t("more")}</span>
              </button>
            )}
          </nav>
        )}

        <Dialog.Root open={sheet !== null} onOpenChange={(o) => !o && close()}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
            <Dialog.Content aria-describedby={undefined} className="v2-sheet domain-cipher">
              <Dialog.Title className="text-xl font-extrabold">{t(sheet === "more" ? "more" : "account")}</Dialog.Title>
              {sheet === "more" ? (
                <ul className="mt-4 grid grid-cols-3 gap-2">
                  {items.slice(4).map((item) => (
                    <li key={item.href}>
                      <Link href={item.href} onClick={close} className="grid min-h-24 place-content-center justify-items-center gap-2 rounded-2xl bg-ink/6 p-2 text-center text-xs font-semibold no-underline">
                        <Icon name={item.icon} className="size-7 text-accent" />
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-4">{controls}</div>
              )}
              <Dialog.Close className="v2-cta v2-ghost mt-5 w-full">{t("close")}</Dialog.Close>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </MotionConfig>
  );
}
