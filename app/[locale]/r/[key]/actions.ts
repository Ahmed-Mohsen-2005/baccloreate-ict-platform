"use server";

import { isReportKey, keyHash } from "@/lib/codes";
import { createAdminClient } from "@/lib/supabase/admin";

async function mark(key: string, seen: boolean, reply: string): Promise<{ ok: boolean }> {
  if (!isReportKey(key)) return { ok: false };
  const { data, error } = await createAdminClient().rpc("mark_report", { p_hash: keyHash(key), p_seen: seen, p_reply: reply.slice(0, 500) });
  if (error) console.error("[report]", error.message);
  return { ok: !error && data === true };
}

export async function openedReport(key: string) {
  return mark(key, false, "");
}

/** "I've read it", with an optional reply. Holding the link's key is the permission. */
export async function acknowledgeReport(form: FormData) {
  return mark(String(form.get("feedback_id") ?? ""), true, String(form.get("reply") ?? ""));
}
