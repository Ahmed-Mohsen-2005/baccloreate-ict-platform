import type { SiteSettingsRow } from "@/lib/db/types";

type Settings = Pick<SiteSettingsRow, "teacher_name" | "bio_ar" | "bio_en" | "photo_key"> | null | undefined;
export type Teacher = { name: string; headline: string; bio: string; photo: string | null };

/**
 * The people who teach, from the settings. Several partners share one field each: names separated by a comma,
 * and the bios in another, separated by an empty line, in the same order. If the counts differ, the whole
 * bio goes under the first name, so nothing is attributed to the wrong person silently.
 * When a bio has more than one line, its first line is the headline (what they study or do).
 * `photo_key` lists files of public/teachers in the same order; if the counts differ, nobody gets a photo.
 */
export function teachersFrom(settings: Settings, locale: string): Teacher[] {
  const names = (settings?.teacher_name ?? "").split(/[,،\n]/).map((n) => n.trim()).filter(Boolean);
  const text = ((locale === "ar" ? settings?.bio_ar : settings?.bio_en) ?? "").trim();
  const bios = text.split(/\r?\n\s*\r?\n/).map((b) => b.trim());
  const photos = (settings?.photo_key ?? "").split(",").map((p) => p.trim()).filter((p) => /^[a-z0-9-]+$/.test(p));
  return names.map((name, i) => {
    const [first = "", ...rest] = (bios.length === names.length ? bios[i]! : i === 0 ? text : "").split(/\r?\n/);
    return { name, headline: rest.length ? first.trim() : "", bio: rest.length ? rest.join("\n").trim() : first, photo: photos.length === names.length ? `/teachers/${photos[i]}.webp` : null };
  });
}
