"use client";

import { startTransition, useTransition, type ComponentProps } from "react";
import { useTranslations } from "next-intl";
import type { ActionResult } from "@/lib/action-result";
import { useToast } from "./toast";

/** A plain form whose server action answers with the shared "saved / not saved" message. Typed text survives a failure. */
export function ActionForm({ action, done, resetOnDone = false, children, ...props }: Omit<ComponentProps<"form">, "action" | "onSubmit"> & {
  action: (form: FormData) => Promise<ActionResult>; done?: string; resetOnDone?: boolean;
}) {
  const t = useTranslations("common");
  const toast = useToast();
  const [pending, start] = useTransition();
  return (
    <form
      {...props}
      // Before the page is interactive the browser posts straight to the action.
      action={action as unknown as (form: FormData) => Promise<void>}
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending) return;
        const form = e.currentTarget;
        const data = new FormData(form, (e.nativeEvent as SubmitEvent).submitter);
        start(async () => {
          const { ok, notice }: ActionResult = await action(data).catch(() => ({ ok: false }));
          toast(ok ? { text: notice ?? done ?? t("saved") } : { text: notice ?? t("notSaved"), tone: "error" });
          if (ok && resetOnDone) form.reset();
        });
      }}
    >
      {children}
    </form>
  );
}

/** For useActionState forms: React empties a form after its action, which would lose the text when a field is wrong. */
export function keepValues(action: (form: FormData) => void) {
  return {
    action,
    onSubmit: (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      startTransition(() => action(data));
    },
  };
}
