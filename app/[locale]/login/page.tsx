import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicShell } from "@/components/site/public-shell";
import { Button, Notice } from "@/components/ui";
import { Link, redirect } from "@/i18n/navigation";
import { getViewer, homeFor } from "@/lib/auth/viewer";
import { getSiteSettings } from "@/lib/curriculum";
import { pageTitle } from "@/lib/page-title";
import { startGoogleSignIn } from "./actions";
import { CodeForm } from "./code-form";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ as?: string; error?: string; why?: string; checkin?: string }> };

const GOOGLE_ERRORS = ["google_unknown", "google_failed", "not_teacher", "generic"] as const;

export const generateMetadata = pageTitle("login");

/** Students and parents choose who they are; the teachers' door is a quiet link below. */
export default async function LoginPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { as, error, why, checkin } = await searchParams;
  const reason = /^[a-z_]{2,20}$/.test(why ?? "") ? why : null; // short code for support, never free text
  const t = await getTranslations("login");

  const [viewer, settings] = await Promise.all([getViewer(), getSiteSettings()]);
  // The attendance QR opens this page, so it works whether or not the student is signed in.
  const scanned = /^[0-9]{4}$/.test(checkin ?? "") ? checkin : undefined;
  if (viewer?.role) redirect({ href: scanned && viewer.role === "student" ? { pathname: "/s/checkin", query: { code: scanned } } : homeFor(viewer.role), locale });

  const who = as === "parent" || as === "teacher" ? as : "student";
  const googleError = GOOGLE_ERRORS.find((e) => e === error);
  const google = (
    <form action={startGoogleSignIn} className="flex flex-col gap-2">
      <input type="hidden" name="as" value={who === "teacher" ? "teacher" : "member"} />
      <Button type="submit" variant={who === "teacher" ? "primary" : "secondary"} className="min-h-14">{t("google")}</Button>
      <p className="text-center text-sm text-pencil">{t(who === "teacher" ? "teacherHint" : "googleHint")}</p>
    </form>
  );

  return (
    <PublicShell settings={settings} viewer={viewer} locale={locale} showLogin={false}>
      <main id="main" className="mx-auto w-full max-w-md px-5 pt-8 sm:pt-14">
        <h1 className="text-3xl font-extrabold">{t(who === "teacher" ? "teacherTitle" : "title")}</h1>

        {who !== "teacher" && (
          <nav aria-label={t("who")} className="mt-5 grid grid-cols-2 gap-1 rounded-[18px] bg-ink/7 p-1">
            {(["student", "parent"] as const).map((key) => (
              <Link key={key} href={{ pathname: "/login", query: { as: key } }} replace aria-current={who === key ? "page" : undefined}
                className="inline-flex min-h-12 items-center justify-center rounded-[14px] font-semibold no-underline aria-[current=page]:bg-accent aria-[current=page]:text-paper">
                {t(key === "student" ? "asStudent" : "asParent")}
              </Link>
            ))}
          </nav>
        )}

        <div className="mt-6 flex flex-col gap-5">
          {googleError && (
            <Notice tone="error">
              {t(`errors.${googleError}`)}
              {reason && <span className="mt-1 block text-xs text-pencil" dir="ltr">code: {reason}</span>}
            </Notice>
          )}
          {who === "teacher" ? google : (
            <>
              <CodeForm key={who} kind={who} checkin={who === "student" ? scanned : undefined} />
              <p className="flex items-center gap-4 text-sm text-pencil before:h-px before:flex-1 before:bg-ink/15 after:h-px after:flex-1 after:bg-ink/15">{t("or")}</p>
              {google}
            </>
          )}
        </div>

        <p className="mt-8 flex flex-wrap justify-between gap-x-6 border-t border-ink/12 pt-3 text-sm">
          {who !== "teacher" && <Link href="/join" className="inline-flex min-h-11 items-center underline underline-offset-4">{t("noCode")}</Link>}
          <Link href={{ pathname: "/login", query: { as: who === "teacher" ? "student" : "teacher" } }} replace className="inline-flex min-h-11 items-center text-pencil underline underline-offset-4">
            {t(who === "teacher" ? "notTeacher" : "teacherLink")}
          </Link>
        </p>
      </main>
    </PublicShell>
  );
}
