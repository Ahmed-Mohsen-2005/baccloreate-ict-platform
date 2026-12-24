import type { SiteSettingsRow } from "@/lib/db/types";

type Settings = Pick<SiteSettingsRow, "teacher_name" | "bio_ar" | "bio_en"> | null | undefined;

/**
 * The partners as the landing page shows them. Settings keeps the names in one field, separated by a comma,
 * and the bios in another, separated by an empty line, in the same order. If the counts differ, the whole
 * bio goes under the first name, so nothing is attributed to the wrong person silently.
 */
export function teachersFrom(settings: Settings, locale: string): { name: string; bio: string }[] {
  const names = (settings?.teacher_name ?? "").split(/[,،\n]/).map((n) => n.trim()).filter(Boolean);
  const text = ((locale === "ar" ? settings?.bio_ar : settings?.bio_en) ?? "").trim();
  const bios = text.split(/\r?\n\s*\r?\n/).map((b) => b.trim());
  return names.map((name, i) => ({ name, bio: bios.length === names.length ? bios[i]! : i === 0 ? text : "" }));
}
