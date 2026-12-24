import { useTranslations } from "next-intl";

/** Shown inside the app frame while a page fetches its data. Sized like a heading and two panels, so little moves. */
export function PageLoading() {
  const t = useTranslations("app");
  return (
    <div role="status" className="loading-block">
      <span className="sr-only">{t("loading")}</span>
      <div className="h-10 w-2/3 max-w-sm rounded-2xl bg-ink/10" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]"><div className="h-64 rounded-3xl bg-ink/7" /><div className="h-40 rounded-3xl bg-ink/7" /></div>
    </div>
  );
}
