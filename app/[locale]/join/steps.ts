import { normalisePhone } from "@/lib/phone";
import type { JoinField, JoinState } from "./actions";

/** Which fields belong to which step. `email` covers both addresses, so it is checked per step below. */
export const STEP_FIELDS: JoinField[][] = [["name", "grade", "venue", "studentPhone"], ["parentPhone", "email"], ["consent"]];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** The same rules as the server action, for one step, so a mistake shows before moving on. */
export function checkStep(step: number, data: FormData): NonNullable<JoinState["errors"]> {
  const get = (k: string) => String(data.get(k) ?? "").trim();
  const errors: NonNullable<JoinState["errors"]> = {};
  if (step === 0) {
    if (get("name").length < 2) errors.name = true;
    if (!get("grade")) errors.grade = true;
    if (!get("venue")) errors.venue = true;
    if (get("studentPhone") && !normalisePhone(get("studentPhone")).ok) errors.studentPhone = true;
    if (get("studentEmail") && !EMAIL.test(get("studentEmail"))) errors.email = true;
  } else if (step === 1) {
    if (!normalisePhone(get("parentPhone")).ok) errors.parentPhone = true;
    if (get("parentEmail") && !EMAIL.test(get("parentEmail"))) errors.email = true;
  } else if (get("consent") !== "on") errors.consent = true;
  return errors;
}

/** The first step that holds one of the server's errors. */
export function stepOf(errors: NonNullable<JoinState["errors"]>): number {
  const i = STEP_FIELDS.findIndex((fields) => fields.some((f) => errors[f]));
  return i < 0 ? 0 : i;
}
