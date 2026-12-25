"use client";

import type { ComponentProps } from "react";
import { ActionForm } from "@/components/app/action-form";
import { useClosePanel } from "@/components/app/panel";

/** A form inside a panel that closes it once the server has saved. */
export function ClosingForm({ action, ...props }: ComponentProps<typeof ActionForm>) {
  const close = useClosePanel();
  return (
    <ActionForm
      {...props}
      action={async (form) => {
        const res = await action(form);
        if (res.ok) close();
        return res;
      }}
    />
  );
}
