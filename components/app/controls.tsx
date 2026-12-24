import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { signOut } from "@/app/actions/auth";
import { setTheme } from "@/app/actions/preferences";
import { LanguageSwitch } from "@/components/language-switch";

/** Theme, language and sign out: the contents of the account sheet. */
export async function AccountControls({ theme, signedIn = true }: { theme: "system" | "light" | "dark"; signedIn?: boolean }) {
  const t = await getTranslations("common");
  const stored = (await cookies()).get("theme")?.value;
  const active = stored === "light" || stored === "dark" || stored === "system" ? stored : theme;
  const themes = [
    { value: "system", label: t("themeSystem") },
    { value: "light", label: t("themeLight") },
    { value: "dark", label: t("themeDark") },
  ] as const;
  return (
    <div className="flex flex-col gap-4">
      <form action={setTheme} aria-label={t("theme")} className="grid grid-cols-3 gap-2">
        {themes.map((o) => (
          <button key={o.value} name="theme" value={o.value} aria-pressed={active === o.value} className="v2-opt text-center">
            {o.label}
          </button>
        ))}
      </form>
      <div className="flex min-h-11 items-center justify-between font-semibold">
        <LanguageSwitch />
        {signedIn && (
          <form action={signOut}>
            <button className="min-h-11 text-margin underline underline-offset-4">{t("signOut")}</button>
          </form>
        )}
      </div>
    </div>
  );
}
