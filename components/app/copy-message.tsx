"use client";

import { useTranslations } from "next-intl";
import { useToast } from "@/components/app/toast";
import { Button } from "@/components/ui";
import { messageOf } from "@/lib/whatsapp";

/** WhatsApp on a computer can drop the line breaks of a prefilled message. Pasting the copied text keeps them. */
export function CopyMessage({ href }: { href: string }) {
  const t = useTranslations("common");
  const toast = useToast();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(messageOf(href));
      toast({ text: t("messageCopied") });
    } catch {
      toast({ text: t("notCopied"), tone: "error" });
    }
  };
  return <Button type="button" variant="quiet" onClick={() => void copy()}>{t("copyMessage")}</Button>;
}
