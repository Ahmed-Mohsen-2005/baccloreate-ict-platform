"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui";
import { useRouter } from "@/i18n/navigation";
import type { ActionResult } from "@/lib/action-result";
import { useToast } from "./toast";

/** Nothing is deleted with one tap: name the thing, say what is lost, and put the focus on "cancel". */
export function ConfirmAction({ action, fields, label, ariaLabel, title, body, confirm, done, href, variant = "quiet" }: {
  action: (form: FormData) => Promise<ActionResult>;
  fields: Record<string, string>;
  label: string;
  ariaLabel?: string;
  title: string;
  body: string;
  confirm: string;
  done: string;
  /** Where to go afterwards, when the current page no longer makes sense. */
  href?: string;
  /** "primary" is for steps that publish something; the others take something away. */
  variant?: "quiet" | "danger" | "primary";
}) {
  const t = useTranslations("common");
  const toast = useToast();
  const router = useRouter();
  const cancel = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  const run = () =>
    start(async () => {
      const form = new FormData();
      for (const [k, v] of Object.entries(fields)) form.set(k, v);
      const { ok, notice }: ActionResult = await action(form).catch(() => ({ ok: false }));
      setOpen(false);
      toast(ok ? { text: notice ?? done } : { text: t("notSaved"), tone: "error" });
      if (ok && href) router.push(href);
    });

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !pending && setOpen(o)}>
      <Dialog.Trigger asChild>
        <Button type="button" variant={variant} aria-label={ariaLabel}>{label}</Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
        <Dialog.Content role="alertdialog" onOpenAutoFocus={(e) => { e.preventDefault(); cancel.current?.focus(); }} className="v2-sheet domain-cipher">
          <Dialog.Title className="text-xl font-extrabold">{title}</Dialog.Title>
          <Dialog.Description className="mt-2 text-pencil">{body}</Dialog.Description>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <Button ref={cancel} type="button" variant="secondary" disabled={pending} onClick={() => setOpen(false)}>{t("cancel")}</Button>
            <Button type="button" variant={variant === "primary" ? "primary" : "danger"} disabled={pending} onClick={run}>{pending ? t("loading") : confirm}</Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
