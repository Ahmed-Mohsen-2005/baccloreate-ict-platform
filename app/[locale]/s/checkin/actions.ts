"use server";

import { getLocale } from "next-intl/server";
import { requireRole } from "@/lib/auth/viewer";
import { toWesternDigits } from "@/lib/digits";
import { createClient } from "@/lib/supabase/server";

export type CheckinState = { done?: "present" | "late" | "absent"; error?: "invalid" | "rateLimited" | "generic" };

/** Student enters (or scans) the 4-digit code. The database decides if it is valid for their group. */
export async function checkIn(_prev: CheckinState, formData: FormData): Promise<CheckinState> {
  await requireRole("student", await getLocale());
  const code = toWesternDigits(String(formData.get("code") ?? "")).replace(/\D/g, "").slice(0, 4);
  if (!/^[0-9]{4}$/.test(code)) return { error: "invalid" };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("check_in", { p_code: code });
  if (error) console.error("[checkin]", error.message);
  if (data === "present" || data === "late" || data === "absent") return { done: data };
  return { error: data === "invalid" ? "invalid" : data === "limited" ? "rateLimited" : "generic" };
}
