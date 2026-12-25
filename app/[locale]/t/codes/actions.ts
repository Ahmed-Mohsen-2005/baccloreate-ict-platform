"use server";

import { getLocale } from "next-intl/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/viewer";
import { platformName } from "@/lib/brand";
import { generateCode, hmacCode } from "@/lib/codes";
import { serverEnv } from "@/lib/env";
import { siteUrl } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";
import { buildWaLink, codesMessage } from "@/lib/whatsapp";

export type PrepareResult =
  | { ok: true; link: string; children: { name: string; code: string }[]; parentCode: string }
  | { ok: false };

type Supabase = Awaited<ReturnType<typeof createClient>>;

type Person = { type: "student" | "parent"; id: string };

/** New codes for everyone in one step, so a failure never leaves half a family locked out. Retries the rare HMAC collision. */
async function issueAll(supabase: Supabase, people: Person[]): Promise<string[] | null> {
  const pepper = serverEnv().CODE_PEPPER;
  for (let attempt = 0; attempt < 3; attempt++) {
    const codes = people.map(() => generateCode());
    const { error } = await supabase.rpc("issue_access_codes", { p_codes: people.map((p, i) => ({ ...p, hmac: hmacCode(codes[i]!, pepper) })) });
    if (!error) return codes;
    console.error("[codes] issue failed:", error.message);
    if (error.code !== "23505") return null; // only retry unique-violation collisions
  }
  return null;
}

/**
 * Creates new codes for every child in the family and the parent, builds the Arabic
 * WhatsApp message and records the send in the outbox (without the codes).
 * Plaintext codes exist only in this response.
 */
export async function prepareFamilyCodes(parentId: string): Promise<PrepareResult> {
  const locale = await getLocale();
  await requireRole("teacher", locale);
  const id = z.uuid().safeParse(parentId);
  if (!id.success) return { ok: false };

  const supabase = await createClient();
  const [{ data: parent }, { data: links }, { data: settings }] = await Promise.all([
    supabase.from("parents").select("id, phone_e164").eq("id", id.data).is("deleted_at", null).maybeSingle(),
    supabase.from("guardianships").select("student_id").eq("parent_id", id.data),
    supabase.from("site_settings").select("platform_name_ar, platform_name_en, teacher_title").maybeSingle(),
  ]);
  if (!parent) return { ok: false };

  const { data: students } = await supabase
    .from("students")
    .select("id, display_name, gender")
    .in("id", (links ?? []).map((l) => l.student_id))
    .eq("status", "active")
    .is("deleted_at", null)
    .order("display_name");
  if (!students?.length) return { ok: false };

  const codes = await issueAll(supabase, [...students.map((x) => ({ type: "student" as const, id: x.id })), { type: "parent", id: parent.id }]);
  if (!codes) return { ok: false };
  const children = students.map((x, n) => ({ name: x.display_name, gender: x.gender, code: codes[n]! }));
  const parentCode = codes[students.length]!;

  // The message is Arabic whatever language the teacher works in, so are the page it opens and the platform name (then English, then the old title).
  const loginUrl = `${siteUrl()}/login?as=parent`;
  const text = codesMessage({ platformName: platformName(settings, "ar", ""), children, parentCode, loginUrl });

  await supabase.from("messages").insert({
    template: "codes",
    recipient_parent_id: parent.id,
    recipient_phone: parent.phone_e164,
    payload: { student_ids: students.map((s) => s.id) },
    status: "draft",
  });
  // No revalidatePath here: refreshing the list would take this family off the screen together with the codes just shown.

  return {
    ok: true,
    link: buildWaLink(parent.phone_e164, text),
    children: children.map(({ name, code }) => ({ name, code })),
    parentCode,
  };
}

/** The teacher opened WhatsApp for this family: only now does it count as sent. */
export async function markCodesOpened(parentId: string): Promise<void> {
  await requireRole("teacher", await getLocale());
  const id = z.uuid().safeParse(parentId);
  if (!id.success) return;
  const supabase = await createClient();
  const { error } = await supabase.from("messages").update({ status: "opened" }).eq("template", "codes").eq("recipient_parent_id", id.data).eq("status", "draft");
  if (error) console.error("[codes] mark opened:", error.message);
}
