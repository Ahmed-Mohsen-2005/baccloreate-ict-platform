import { getTranslations } from "next-intl/server";
import { AccountControls } from "@/components/app/controls";
import { BrandMark } from "@/components/brand-mark";
import { Link } from "@/i18n/navigation";
import { homeFor, type Viewer } from "@/lib/auth/viewer";
import { platformName } from "@/lib/brand";
import type { SiteSettingsRow } from "@/lib/db/types";

/** One frame for every page a visitor can open. The menu is a native popover, so it needs no script of ours. */
export async function PublicShell({ settings, viewer, locale, showLogin = true, children }: { settings: SiteSettingsRow | null; viewer: Viewer | null; locale: string; showLogin?: boolean; children: React.ReactNode }) {
  const [t, tm, tp] = await Promise.all([getTranslations("site"), getTranslations("meta"), getTranslations("privacy")]);
  return (
    <div className="v2 domain-cipher flex flex-col">
      <div className="v2-ambient" aria-hidden />
      <header className="mx-auto flex w-full max-w-6xl items-center gap-2 px-5 pt-3">
        <Link href="/" className="me-auto flex min-h-11 min-w-0 items-center gap-2.5 font-display font-extrabold leading-tight no-underline sm:text-lg">
          <BrandMark className="size-7 shrink-0" />
          {platformName(settings, locale, tm("title"))}
        </Link>
        {showLogin && (
          <Link href={viewer?.role ? homeFor(viewer.role) : "/login"} className="inline-flex min-h-11 shrink-0 items-center rounded-[14px] bg-ink px-5 font-semibold text-paper no-underline">
            {t(viewer?.role ? "open" : "login")}
          </Link>
        )}
        <button type="button" popoverTarget="site-menu" aria-label={t("menu")} className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-ink/8">
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden><path d="M5 8h14M5 16h14" /></svg>
        </button>
        <div id="site-menu" popover="auto" className="site-menu">
          <AccountControls theme={viewer?.theme ?? "system"} signedIn={Boolean(viewer)} />
        </div>
      </header>
      {children}
      <footer className="mx-auto mt-auto w-full max-w-6xl px-5 pb-6 pt-10 text-sm text-pencil">
        <Link href="/privacy" className="inline-flex min-h-11 items-center underline underline-offset-4">{tp("title")}</Link>
      </footer>
    </div>
  );
}
