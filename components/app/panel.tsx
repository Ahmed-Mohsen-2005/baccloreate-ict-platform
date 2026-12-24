"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { createContext, useContext, useState } from "react";
import { useTranslations } from "next-intl";
import { buttonClass } from "@/components/ui";

const PanelContext = createContext<() => void>(() => {});
/** Lets a form inside a panel close it after saving. Outside a panel it does nothing. */
export const useClosePanel = () => useContext(PanelContext);

/** A form that opens when it is needed, so the page itself stays a list. A stray tap outside never loses typed text. */
export function Panel({ label, title, variant = "primary", defaultOpen = false, className = "", children }: {
  label: string; title: string; variant?: "primary" | "secondary"; defaultOpen?: boolean; className?: string; children: React.ReactNode;
}) {
  const t = useTranslations("common");
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className={buttonClass(variant, className)}>{label}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
        <Dialog.Content aria-describedby={undefined} onInteractOutside={(e) => e.preventDefault()} className="v2-sheet v2-panel domain-cipher">
          <div className="mb-4 flex items-center justify-between gap-3">
            <Dialog.Title className="text-xl font-extrabold">{title}</Dialog.Title>
            <Dialog.Close className="min-h-11 shrink-0 px-2 font-semibold underline underline-offset-4">{t("close")}</Dialog.Close>
          </div>
          <PanelContext.Provider value={() => setOpen(false)}>{children}</PanelContext.Provider>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
