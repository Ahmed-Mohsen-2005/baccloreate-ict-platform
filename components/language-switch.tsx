"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";

export function LanguageSwitch() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("common");
  const other = locale === "ar" ? "en" : "ar";
  return (
    <Link
      href={pathname} locale={other} lang={other}
      // Keep what follows the "?" (parent sign-in, an attendance code, a week), which the plain link would drop.
      onClick={(e) => {
        if (!window.location.search || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        router.push(pathname + window.location.search, { locale: other });
      }}
      className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
    >
      {t("language")}
    </Link>
  );
}
