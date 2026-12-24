import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

/** `export const generateMetadata = pageTitle("teacher.students")`: the tab title from the page's own heading. */
export function pageTitle(key: string) {
  return async ({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> => {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "titles" });
    return { title: t(key) };
  };
}
