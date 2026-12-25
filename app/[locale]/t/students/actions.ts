"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { z } from "zod";
import { result, type ActionResult } from "@/lib/action-result";
import { requireRole } from "@/lib/auth/viewer";
import { readNewStudent, type NewStudentError } from "@/lib/new-student";
import { normalisePhone } from "@/lib/phone";
import { normaliseSearch } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";

export type StudentFormState = {
  saved?: boolean;
  failed?: boolean;
  errors?: Partial<Record<"name" | "phone" | "email" | "emailTaken", true>>;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type AddStudentResult = { ok: true } | { ok: false; errors: NewStudentError[] };

/** One student, with the same transaction, parent link and recorded consent as the file import. Never overwrites anyone. */
export async function addStudent(formData: FormData): Promise<AddStudentResult> {
  await requireRole("teacher", await getLocale());
  const supabase = await createClient();
  const [groups, grades] = await Promise.all([
    supabase.from("groups").select("id, grade_level_id, edition").is("archived_at", null),
    supabase.from("grade_levels").select("id, code"),
  ]);
  if (groups.error || grades.error) return { ok: false, errors: [] };
  const codeOf = new Map(grades.data.map((g) => [g.id, g.code]));
  const read = readNewStudent(
    (k) => String(formData.get(k) ?? ""),
    groups.data.map((g) => ({ id: g.id, edition: g.edition, grade_code: codeOf.get(g.grade_level_id) ?? "" })),
  );
  if (!read.ok) return read;
  const { row } = read;

  // The import updates a student whose ID it already knows. Here that would silently replace someone else.
  if (row.external_id) {
    const { data, error } = await supabase.from("students").select("id").eq("external_id", row.external_id).maybeSingle();
    if (error) return { ok: false, errors: [] };
    if (data) return { ok: false, errors: ["idTaken"] };
  }
  const { data: parent } = await supabase.from("parents").select("id").eq("phone_e164", row.parent_phone_e164).maybeSingle();
  if (parent) {
    const { data: links } = await supabase.from("guardianships").select("student_id").eq("parent_id", parent.id);
    const { data: siblings } = await supabase.from("students").select("display_name").in("id", (links ?? []).map((l) => l.student_id)).is("deleted_at", null);
    if (siblings?.some((s) => normaliseSearch(s.display_name) === normaliseSearch(row.display_name))) return { ok: false, errors: ["duplicate"] };
  }

  const { error } = await supabase.rpc("import_students", { p_rows: [row], p_attested: true });
  if (error) {
    if (error.code === "23505") return { ok: false, errors: [error.message.includes("parents_email") ? "parentEmailTaken" : error.message.includes("google_email") ? "emailTaken" : "idTaken"] };
    console.error("[students] add failed:", error.message);
    return { ok: false, errors: [] };
  }
  revalidatePath("/[locale]/t", "layout");
  return { ok: true };
}

export async function updateStudent(_prev: StudentFormState, formData: FormData): Promise<StudentFormState> {
  await requireRole("teacher", await getLocale());
  const id = z.uuid().parse(formData.get("id"));
  const get = (k: string) => String(formData.get(k) ?? "").trim();
  const errors: StudentFormState["errors"] = {};

  const name = get("display_name").replace(/\s+/g, " ");
  if (!name || name.length > 120) errors.name = true;
  const rawPhone = get("phone");
  const phone = rawPhone ? normalisePhone(rawPhone) : null;
  if (phone && !phone.ok) errors.phone = true;
  const email = get("google_email").toLowerCase();
  if (email && !EMAIL.test(email)) errors.email = true;
  if (Object.keys(errors).length) return { errors };

  const supabase = await createClient();
  const { data: current } = await supabase.from("students").select("grade_level_id").eq("id", id).single();
  const { data: grade } = await supabase.from("grade_levels").select("editions").eq("id", current?.grade_level_id ?? "").single();
  const requestedEdition = get("edition") === "ar" ? "ar" : "en";
  const groupId = get("group_id");
  const gender = get("gender");
  const status = get("status");

  const { error } = await supabase
    .from("students")
    .update({
      display_name: name,
      group_id: groupId ? z.uuid().parse(groupId) : null,
      edition: grade?.editions.includes(requestedEdition) ? requestedEdition : "en",
      venue: get("venue") === "online" ? "online" : "offline",
      gender: gender === "m" || gender === "f" ? gender : null,
      phone_e164: phone?.ok ? phone.e164 : null,
      google_email: email || null,
      status: status === "archived" ? "archived" : "active",
    })
    .eq("id", id);

  if (error?.code === "23505") return { errors: { emailTaken: true } };
  if (error) return { failed: true };
  revalidatePath("/[locale]/t/students", "layout");
  return { saved: true };
}

/** Adds another parent by phone, e.g. after a wrong number was imported. */
export async function linkParent(form: FormData): Promise<ActionResult> {
  await requireRole("teacher", await getLocale());
  const phone = normalisePhone(String(form.get("phone") ?? ""));
  if (!phone.ok) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.rpc("link_parent", { p_student: z.uuid().parse(form.get("student_id")), p_phone: phone.e164, p_email: "" });
  revalidatePath("/[locale]/t/students", "layout");
  return result(error, "students");
}

/** Ends a parent's access to this student at once. */
export async function unlinkParent(form: FormData): Promise<ActionResult> {
  await requireRole("teacher", await getLocale());
  const supabase = await createClient();
  const { error } = await supabase.rpc("unlink_parent", { p_student: z.uuid().parse(form.get("student_id")), p_parent: z.uuid().parse(form.get("parent_id")) });
  revalidatePath("/[locale]/t/students", "layout");
  return result(error, "students");
}
