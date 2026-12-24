"use server";

import { getLocale } from "next-intl/server";
import { requireRole } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";

export type FinderData = {
  students: { id: string; name: string; group: string | null; keys: (string | null)[] }[];
  groups: { id: string; name: string }[];
};

/** The names behind the quick search. Loaded only when the teacher opens it. */
export async function loadFinder(): Promise<FinderData | null> {
  await requireRole("teacher", await getLocale());
  const supabase = await createClient();
  const [students, groups] = await Promise.all([
    supabase.from("students").select("id, display_name, external_id, phone_e164, group_id").is("deleted_at", null).order("display_name"),
    supabase.from("groups").select("id, name").is("archived_at", null).order("name"),
  ]);
  if (students.error || groups.error) return null;
  const name = new Map(groups.data.map((g) => [g.id, g.name]));
  return {
    students: students.data.map((s) => ({ id: s.id, name: s.display_name, group: name.get(s.group_id ?? "") ?? null, keys: [s.external_id, s.phone_e164] })),
    groups: groups.data,
  };
}
