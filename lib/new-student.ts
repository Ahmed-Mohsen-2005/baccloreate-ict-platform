import type { ImportRow } from "@/lib/import/validate";
import { toWesternDigits } from "./digits";
import { normalisePhone } from "./phone";

export type NewStudentError =
  | "name" | "grade" | "group" | "parentPhone" | "phone" | "email" | "parentEmail" | "consent"
  | "idTaken" | "emailTaken" | "parentEmailTaken" | "duplicate";
export type NewStudentRow = Omit<ImportRow, "rowNumber" | "external_id"> & { external_id: string | null };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Checks the "add one student" form. The group decides the edition, and must belong to the chosen grade. */
export function readNewStudent(
  get: (key: string) => string,
  groups: { id: string; grade_code: string; edition: "ar" | "en" }[],
): { ok: true; row: NewStudentRow } | { ok: false; errors: NewStudentError[] } {
  const errors: NewStudentError[] = [];
  const name = get("display_name").trim().replace(/\s+/g, " ");
  if (!name || name.length > 120) errors.push("name");

  const grade = get("grade");
  if (grade !== "g10" && grade !== "g11") errors.push("grade");
  const groupId = get("group_id").trim();
  const group = groups.find((g) => g.id === groupId);
  if (groupId && group?.grade_code !== grade) errors.push("group");

  const parentPhone = normalisePhone(get("parent_phone"));
  if (!parentPhone.ok) errors.push("parentPhone");
  const phone = get("phone").trim() ? normalisePhone(get("phone")) : null;
  if (phone && !phone.ok) errors.push("phone");

  const email = get("google_email").trim().toLowerCase();
  if (email && !EMAIL.test(email)) errors.push("email");
  const parentEmail = get("parent_email").trim().toLowerCase();
  if (parentEmail && !EMAIL.test(parentEmail)) errors.push("parentEmail");
  if (get("consent") !== "on") errors.push("consent");

  if (errors.length > 0 || !parentPhone.ok || (grade !== "g10" && grade !== "g11")) return { ok: false, errors };
  const gender = get("gender");
  return {
    ok: true,
    row: {
      external_id: toWesternDigits(get("external_id")).trim().slice(0, 64) || null,
      display_name: name,
      grade_code: grade,
      edition: grade === "g10" ? "en" : (group?.edition ?? "en"),
      venue: get("venue") === "online" ? "online" : "offline",
      gender: gender === "m" || gender === "f" ? gender : null,
      phone_e164: phone?.ok ? phone.e164 : null,
      google_email: email || null,
      parent_phone_e164: parentPhone.e164,
      // One shared family Gmail opens the student's account; the parent signs in with a code.
      parent_email: parentEmail && parentEmail !== email ? parentEmail : null,
      group_id: groupId || null,
    },
  };
}
