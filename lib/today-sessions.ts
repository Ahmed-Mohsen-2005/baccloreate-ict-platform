import "server-only";
import { parseSchedule } from "@/lib/db/domain";
import type { Venue } from "@/lib/db/types";
import { sessionsOn } from "@/lib/schedule";
import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;
export type TodaySession = { id: string; group: string; venue: Venue | null; timeZone: string; startsAt: string; endsAt: string; present: number; total: number };

/** Classes around now (14 hours either side), creating today's from each group's weekly schedule (idempotent). Teacher only. */
export async function loadTodaySessions(supabase: Supabase, now: Date): Promise<TodaySession[]> {
  const { data: groups } = await supabase.from("groups").select("id, name, venue, schedule, timezone").is("archived_at", null);
  const wanted = (groups ?? []).flatMap((g) =>
    sessionsOn(parseSchedule(g.schedule), now, g.timezone).map((s) => ({ group_id: g.id, starts_at: s.startsAt.toISOString(), ends_at: s.endsAt.toISOString() })),
  );
  if (wanted.length > 0) await supabase.from("class_sessions").upsert(wanted, { onConflict: "group_id,starts_at", ignoreDuplicates: true });

  const hours14 = 14 * 3600_000;
  const { data: sessions } = await supabase
    .from("class_sessions")
    .select("id, group_id, starts_at, ends_at")
    .gte("starts_at", new Date(now.getTime() - hours14).toISOString())
    .lte("starts_at", new Date(now.getTime() + hours14).toISOString())
    .order("starts_at");
  const ids = (sessions ?? []).map((s) => s.id);
  const [{ data: marks }, { data: students }] = await Promise.all([
    ids.length ? supabase.from("attendance").select("session_id, status").in("session_id", ids) : Promise.resolve({ data: [] as { session_id: string; status: string }[] }),
    supabase.from("students").select("group_id").eq("status", "active").is("deleted_at", null),
  ]);
  return (sessions ?? []).map((s) => {
    const g = (groups ?? []).find((x) => x.id === s.group_id);
    return {
      id: s.id,
      group: g?.name ?? "",
      venue: g?.venue ?? null,
      timeZone: g?.timezone ?? "Africa/Cairo",
      startsAt: s.starts_at,
      endsAt: s.ends_at,
      present: (marks ?? []).filter((m) => m.session_id === s.id && m.status !== "absent").length,
      total: (students ?? []).filter((x) => x.group_id === s.group_id).length,
    };
  });
}

export type PastSession = { id: string; group: string; timeZone: string; startsAt: string; marked: number };

/** Classes of the last two weeks that are no longer on today's list, newest first, so a mark can still be corrected. */
export async function loadPastSessions(supabase: Supabase, now: Date): Promise<PastSession[]> {
  const hour = 3600_000;
  const { data: sessions, error } = await supabase
    .from("class_sessions")
    .select("id, group_id, starts_at")
    .gte("starts_at", new Date(now.getTime() - 14 * 24 * hour).toISOString())
    .lt("starts_at", new Date(now.getTime() - 14 * hour).toISOString())
    .order("starts_at", { ascending: false })
    .limit(30);
  if (error || sessions.length === 0) return [];
  const [{ data: groups }, { data: marks }] = await Promise.all([
    supabase.from("groups").select("id, name, timezone"),
    supabase.from("attendance").select("session_id").in("session_id", sessions.map((s) => s.id)),
  ]);
  const group = new Map((groups ?? []).map((g) => [g.id, g]));
  return sessions.map((s) => ({
    id: s.id,
    group: group.get(s.group_id)?.name ?? "",
    timeZone: group.get(s.group_id)?.timezone ?? "Africa/Cairo",
    startsAt: s.starts_at,
    marked: (marks ?? []).filter((m) => m.session_id === s.id).length,
  }));
}
