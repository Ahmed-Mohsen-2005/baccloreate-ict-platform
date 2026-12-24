"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useTranslations } from "next-intl";

type Toast = { text: string; tone?: "ok" | "error"; action?: { label: string; run: () => void } };
const ToastContext = createContext<(toast: Toast) => void>(() => {});

/** One place, one voice for "saved" and "not saved" on every screen. */
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const t = useTranslations("common");
  const [current, setCurrent] = useState<(Toast & { key: number }) | null>(null);
  const show = useCallback((toast: Toast) => setCurrent((c) => ({ ...toast, key: (c?.key ?? 0) + 1 })), []);

  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setCurrent(null), current.tone === "error" || current.action ? 9000 : 4500);
    return () => clearTimeout(timer);
  }, [current]);

  const error = current?.tone === "error";
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live={error ? "assertive" : "polite"} className="v2-toasts">
        {current && (
          <div key={current.key} className={`v2-toast ${error ? "bg-margin" : "bg-ink"}`}>
            <p className="min-w-0 flex-1 py-2.5 font-semibold">{current.text}</p>
            {current.action && (
              <button type="button" onClick={() => { current.action?.run(); setCurrent(null); }} className="min-h-11 shrink-0 px-2 font-extrabold underline underline-offset-4">
                {current.action.label}
              </button>
            )}
            <button type="button" onClick={() => setCurrent(null)} aria-label={t("close")} className="grid size-11 shrink-0 place-items-center">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
