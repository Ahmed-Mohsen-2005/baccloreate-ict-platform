"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button, Field, Input, Notice, Select } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { submitJoinRequest, type JoinField, type JoinState } from "./actions";
import { STEP_FIELDS, checkStep, stepOf } from "./steps";

const LAST = STEP_FIELDS.length - 1;

/** Three short steps in one form: the student, the parent, the consent. The server checks everything again. */
export function JoinForm({ grades }: { grades: { id: string; label: string }[] }) {
  const t = useTranslations("join");
  const tc = useTranslations("common");
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState(0);
  const [found, setFound] = useState<JoinState["errors"]>({});
  const [state, action, pending] = useActionState<JoinState, FormData>(async (previous, data) => {
    const result = await submitJoinRequest(previous, data);
    if (result.errors) {
      setFound(result.errors);
      setStep(stepOf(result.errors));
    }
    return result;
  }, {});
  const err = found ?? {};

  // Move the reader to the new step's heading, but not on first load.
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) heading.current?.focus();
    moved.current = true;
  }, [step]);

  if (state.ok) {
    return (
      <Notice tone="success">
        <p className="text-lg font-extrabold">{t("sentTitle")}</p>
        <p>{t("sentBody")}</p>
      </Notice>
    );
  }

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); // also keeps the typed values: a form action would clear them after an error
    const data = new FormData(e.currentTarget);
    const errors = checkStep(step, data);
    setFound(errors);
    const firstBad = (Object.keys(errors) as JoinField[])[0];
    if (firstBad) {
      const field = form.current?.elements.namedItem(firstBad === "email" ? (step === 0 ? "studentEmail" : "parentEmail") : firstBad);
      (field instanceof RadioNodeList ? (field[0] as HTMLElement | undefined) : (field as HTMLElement | null))?.focus();
      return;
    }
    if (step < LAST) setStep(step + 1);
    else startTransition(() => action(data));
  };

  const optional = <span className="font-normal text-pencil">{tc("optional")}</span>;
  const title = (i: number) => (
    <h2 ref={i === step ? heading : undefined} tabIndex={-1} className="text-xl font-extrabold outline-none">{t(`steps.${i}`)}</h2>
  );

  return (
    <form ref={form} action={action} onSubmit={submit} noValidate>
      <noscript><style>{".join-step{display:flex!important}.join-next{display:none}.join-send{display:inline-flex!important}"}</style></noscript>
      <p className="text-sm text-pencil">{t("stepOf", { n: step + 1, total: LAST + 1 })}</p>
      <div className="mb-6 mt-2 grid grid-cols-3 gap-2" aria-hidden>
        {STEP_FIELDS.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-colors ${i <= step ? "bg-accent" : "bg-ink/15"}`} />)}
      </div>
      {state.rateLimited && <div className="mb-4"><Notice tone="error">{t("errors.rateLimited")}</Notice></div>}
      {state.failed && <div className="mb-4"><Notice tone="error">{tc("errorGeneric")}</Notice></div>}

      <div className="join-step flex flex-col gap-4" data-active={step === 0}>
        {title(0)}
        <Field id="name" label={t("studentName")} error={err.name && t("errors.name")}>
          <Input id="name" name="name" required autoComplete="off" aria-invalid={Boolean(err.name)} />
        </Field>
        <Field id="grade" label={tc("grade")} error={err.grade && t("errors.grade")}>
          <Select id="grade" name="grade" required defaultValue="" aria-invalid={Boolean(err.grade)}>
            <option value="" disabled />
            {grades.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
          </Select>
        </Field>
        <fieldset>
          <legend className="font-semibold">{tc("venue")}</legend>
          <div className="mt-1 grid grid-cols-2 gap-2">
            {(["online", "offline"] as const).map((v) => (
              <label key={v} className="flex min-h-12 items-center gap-3 rounded-[14px] border border-ink/20 bg-surface px-4 has-checked:border-accent has-checked:bg-accent/12">
                <input type="radio" name="venue" value={v} required className="size-5 accent-accent" /> {tc(v)}
              </label>
            ))}
          </div>
          {err.venue && <p role="alert" className="mt-1 text-xs font-semibold text-margin">{t("errors.venue")}</p>}
        </fieldset>
        <Field id="gender" label={<>{tc("gender")} {optional}</>}>
          <Select id="gender" name="gender" defaultValue="">
            <option value="">{tc("genderUnknown")}</option>
            <option value="m">{tc("male")}</option>
            <option value="f">{tc("female")}</option>
          </Select>
        </Field>
        <Field id="studentPhone" label={<>{t("studentPhone")} {optional}</>} error={err.studentPhone && t("errors.studentPhone")}>
          <Input id="studentPhone" name="studentPhone" type="tel" inputMode="tel" dir="ltr" aria-invalid={Boolean(err.studentPhone)} />
        </Field>
        <Field id="studentEmail" label={<>{t("studentEmail")} {optional}</>} error={step === 0 && err.email && t("errors.email")}>
          <Input id="studentEmail" name="studentEmail" type="email" dir="ltr" aria-invalid={step === 0 && Boolean(err.email)} />
        </Field>
      </div>

      <div className="join-step flex flex-col gap-4" data-active={step === 1}>
        {title(1)}
        <Field id="parentPhone" label={t("parentPhone")} hint={t("parentPhoneHint")} error={err.parentPhone && t("errors.parentPhone")}>
          <Input id="parentPhone" name="parentPhone" type="tel" inputMode="tel" dir="ltr" required autoComplete="tel" aria-invalid={Boolean(err.parentPhone)} />
        </Field>
        <Field id="parentEmail" label={<>{t("parentEmail")} {optional}</>} error={step === 1 && err.email && t("errors.email")}>
          <Input id="parentEmail" name="parentEmail" type="email" dir="ltr" autoComplete="email" aria-invalid={step === 1 && Boolean(err.email)} />
        </Field>
      </div>

      <div className="join-step flex flex-col gap-4" data-active={step === 2}>
        {title(2)}
        <label className="flex cursor-pointer items-start gap-3 rounded-[18px] border border-ink/20 bg-surface p-4">
          <input type="checkbox" name="consent" required className="mt-1 size-6 shrink-0 accent-accent" aria-invalid={Boolean(err.consent)} />
          <span>{t("consent")}</span>
        </label>
        {err.consent && <p role="alert" className="text-xs font-semibold text-margin">{t("errors.consent")}</p>}
        <Link href="/privacy" target="_blank" className="inline-flex min-h-11 items-center underline underline-offset-4">{t("privacyLink")}</Link>
      </div>

      <div className="mt-6 flex gap-3">
        {step > 0 && <Button type="button" variant="secondary" className="join-next" onClick={() => { setFound({}); setStep(step - 1); }}>{tc("back")}</Button>}
        {step < LAST && <Button key="next" type="submit" className="join-next flex-1">{t("next")}</Button>}
        <Button key="send" type="submit" disabled={pending} className={`join-send flex-1 ${step < LAST ? "hidden!" : ""}`}>{t(pending ? "sending" : "submit")}</Button>
      </div>
    </form>
  );
}
