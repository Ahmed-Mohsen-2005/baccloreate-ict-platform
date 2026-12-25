import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "ar"],
  defaultLocale: "en",
  // English at "/", Arabic under "/ar" (the teachers' choice). Never auto-switch from the browser language.
  // Old "/en/…" links are redirected here without the prefix.
  localePrefix: "as-needed",
  localeDetection: false,
});

export type Locale = (typeof routing.locales)[number];
