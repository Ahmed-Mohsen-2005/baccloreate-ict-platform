import "server-only";
import type { createClient } from "@/lib/supabase/server";

/** The lesson of the group's most recent class that had one, or null. */
export async function latestLessonId(supabase: Awaited<ReturnType<typeof createClient>>, groupId: string | null, now: Date): Promise<string | null> {
  if (!groupId) return null;
  const { data } = await supabase
    .from("class_sessions")
    .select("lesson_id")
    .eq("group_id", groupId)
    .lte("starts_at", now.toISOString())
    .not("lesson_id", "is", null)
    .order("starts_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data?.lesson_id ?? null;
}
