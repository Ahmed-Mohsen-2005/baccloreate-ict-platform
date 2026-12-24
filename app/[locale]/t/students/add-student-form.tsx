"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { useToast } from "@/components/app/toast";
import { Button, Field, Input, Notice, Select, buttonClass } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import type { NewStudentError } from "@/lib/new-student";
import { addStudent } from "./actions";

type Group = { id: string; name: string; grade_code: string; venue: "online" | "offline" };
/** Which field each problem belongs to, top to bottom. */
const FIELD: Record<NewStudentError, string> = {
  name: "display_name", duplicate: "display_name", grade: "grade", group: "group_id", parentPhone: "parent_phone", consent: "consent",
  phone: "phone", email: "google_email", emailTaken: "google_email", parentEmail: "parent_email", parentEmailTaken: "parent_email", idTaken: "external_id",
};
const EXTRA = ["phone", "google_email", "parent_email", "external_id"];

/** Four answers are enough to add a student between two classes; the rest is optional. */
export function AddStudentForm({ grades, groups }: { grades: { code: string; label: string }[]; groups: Group[] }) {
  const t = useTranslations("teacher.students");
  const tc = useTranslations("common");
  const toast = useToast();
  const form = useRef<HTMLFormElement>(null);
  const [grade, setGrade] = useState(grades[0]?.code ?? "");
  const [group, setGroup] = useState("");
  const [venue, setVenue] = useState<"online" | "offline">("offline");
  const [errors, setErrors] = useState<NewStudentError[]>([]);
  const [failed, setFailed] = useState(false);
  const [extra, setExtra] = useState(false);
  const [added, setAdded] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const options = groups.filter((g) => g.grade_code === grade);

  useEffect(() => {
    const first = errors[0];
    if (first) form.current?.querySelector<HTMLElement>(`[name="${FIELD[first]}"]`)?.focus();
  }, [errors]);

  const error = (name: string) => {
    const code = errors.find((e) => FIELD[e] === name);
    return code && t(`errors.${code === "parentEmail" ? "email" : code}`);
  };

  if (added !== null) {
    return (
      <div className="flex flex-col gap-4">
        <Notice tone="success">{t("added", { name: added })}</Notice>
        <Link href="/t/codes" className={buttonClass("primary")}>{t("sendCodesNow")}</Link>
        <Button type="button" variant="secondary" onClick={() => setAdded(null)}>{t("addAnother")}</Button>
      </div>
    );
  }

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const data = new FormData(e.currentTarget);
    setFailed(false);
    start(async () => {
      const res = await addStudent(data).catch(() => ({ ok: false as const, errors: [] as NewStudentError[] }));
      if (!res.ok) {
        const order = Object.keys(FIELD);
        const sorted = [...res.errors].sort((a, b) => order.indexOf(a) - order.indexOf(b));
        if (sorted.some((x) => EXTRA.includes(FIELD[x]))) setExtra(true);
        setErrors(sorted);
        setFailed(sorted.length === 0);
        return;
      }
      setErrors([]);
      setExtra(false);
      const name = String(data.get("display_name")).trim();
      setAdded(name);
      toast({ text: t("added", { name }) });
    });
  };

  return (
    <form ref={form} onSubmit={submit} noValidate className="flex flex-col gap-4">
      {failed && <Notice tone="error">{tc("notSaved")}</Notice>}
      <Field id="n-name" label={tc("name")} error={error("display_name")}>
        <Input id="n-name" name="display_name" maxLength={120} autoComplete="off" aria-invalid={Boolean(error("display_name"))} aria-describedby="n-name-error" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="n-grade" label={tc("grade")} error={error("grade")}>
          <Select id="n-grade" name="grade" value={grade} onChange={(e) => { setGrade(e.target.value); setGroup(""); }}>
            {grades.map((g) => <option key={g.code} value={g.code}>{g.label}</option>)}
          </Select>
        </Field>
        <Field id="n-group" label={tc("group")} error={error("group_id")}>
          <Select id="n-group" name="group_id" value={group} onChange={(e) => { setGroup(e.target.value); setVenue(options.find((g) => g.id === e.target.value)?.venue ?? venue); }}>
            <option value="">{tc("noGroup")}</option>
            {options.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </Select>
        </Field>
      </div>
      <Field id="n-parent" label={t("parentPhone")} hint={t("parentPhoneHint")} error={error("parent_phone")}>
        <Input id="n-parent" name="parent_phone" type="tel" dir="ltr" autoComplete="off" aria-invalid={Boolean(error("parent_phone"))} aria-describedby="n-parent-hint n-parent-error" />
      </Field>
      <Field id="n-venue" label={tc("venue")}>
        <Select id="n-venue" name="venue" value={venue} onChange={(e) => setVenue(e.target.value === "online" ? "online" : "offline")}>
          <option value="offline">{tc("offline")}</option>
          <option value="online">{tc("online")}</option>
        </Select>
      </Field>

      <details open={extra} onToggle={(e) => setExtra(e.currentTarget.open)}>
        <summary className="min-h-11 cursor-pointer py-2 font-semibold">{t("moreFields")}</summary>
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <Field id="n-phone" label={t("studentPhone")} error={error("phone")}><Input id="n-phone" name="phone" type="tel" dir="ltr" autoComplete="off" aria-invalid={Boolean(error("phone"))} /></Field>
          <Field id="n-gender" label={tc("gender")}>
            <Select id="n-gender" name="gender" defaultValue="">
              <option value="">{tc("genderUnknown")}</option>
              <option value="m">{tc("male")}</option>
              <option value="f">{tc("female")}</option>
            </Select>
          </Field>
          <Field id="n-email" label={t("googleEmail")} error={error("google_email")}><Input id="n-email" name="google_email" type="email" dir="ltr" autoComplete="off" aria-invalid={Boolean(error("google_email"))} /></Field>
          <Field id="n-pemail" label={t("parentEmail")} error={error("parent_email")}><Input id="n-pemail" name="parent_email" type="email" dir="ltr" autoComplete="off" aria-invalid={Boolean(error("parent_email"))} /></Field>
          <Field id="n-ext" label={tc("studentId")} error={error("external_id")}><Input id="n-ext" name="external_id" dir="ltr" maxLength={64} autoComplete="off" aria-invalid={Boolean(error("external_id"))} /></Field>
        </div>
      </details>

      <div>
        <label className="flex min-h-11 items-start gap-3">
          <input type="checkbox" name="consent" className="mt-1 size-6 shrink-0" aria-invalid={Boolean(error("consent"))} aria-describedby="n-consent-error" />
          <span>{t("consent")}</span>
        </label>
        {error("consent") && <p id="n-consent-error" role="alert" className="text-xs font-semibold text-margin">{error("consent")}</p>}
      </div>
      <Button type="submit" disabled={pending}>{pending ? tc("loading") : t("addSubmit")}</Button>
    </form>
  );
}
