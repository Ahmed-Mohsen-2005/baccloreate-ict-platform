import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

/** Wrong address, or something that was removed. The wire simply stops: no signal here. */
export default async function NotFound() {
  const t = await getTranslations("app.notFound");
  return (
    <main id="main" className="mx-auto grid min-h-[80dvh] max-w-md place-content-center gap-4 px-5">
      <svg viewBox="0 0 200 60" className="w-full text-accent" fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" aria-hidden>
        <path d="M4 30h72" /><path d="M96 30h.01M116 30h.01M136 30h.01" opacity={0.5} /><circle cx={178} cy={30} r={14} strokeDasharray="6 9" />
      </svg>
      <h1 className="text-3xl font-extrabold">{t("title")}</h1>
      <p className="text-lg text-pencil">{t("body")}</p>
      <Link href="/" className="v2-cta">{t("home")}</Link>
    </main>
  );
}
