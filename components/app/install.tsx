"use client";

import { useTranslations } from "next-intl";
import { useEffect, useSyncExternalStore } from "react";

// Chrome offers installation once, early, through an event; it is kept here until the person asks for it.
type InstallEvent = Event & { prompt: () => Promise<unknown> };
let offer: InstallEvent | null = null;
const listeners = new Set<() => void>();
const setOffer = (event: InstallEvent | null) => {
  offer = event;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};

/** Registers the worker behind offline lessons. Not in development, where saved files would hide changes. */
export function AppWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch((e: unknown) => console.error("[offline]", e));
    const keep = (e: Event) => { e.preventDefault(); setOffer(e as InstallEvent); };
    const clear = () => setOffer(null);
    window.addEventListener("beforeinstallprompt", keep);
    window.addEventListener("appinstalled", clear);
    return () => {
      window.removeEventListener("beforeinstallprompt", keep);
      window.removeEventListener("appinstalled", clear);
    };
  }, []);
  return null;
}

type Way = "offer" | "ios" | "none";
function installWay(): Way {
  if (offer) return "offer";
  const installed = window.matchMedia("(display-mode: standalone)").matches || ("standalone" in navigator && navigator.standalone === true);
  return !installed && /iPhone|iPad/.test(navigator.userAgent) ? "ios" : "none";
}

/** "Put it on my phone". Shown only where it can work: a button on Android and desktop, the two steps on iPhone. */
export function InstallApp() {
  const t = useTranslations("install");
  const way = useSyncExternalStore<Way>(subscribe, installWay, () => "none");
  if (way === "none") return null;
  if (way === "ios") return <p className="text-pencil">{t("ios")}</p>;
  return (
    <button type="button" className="v2-cta v2-ghost w-full" onClick={() => { const event = offer; setOffer(null); void event?.prompt(); }}>{t("button")}</button>
  );
}

/** Saves the open lesson for reading without a connection. */
export function KeepOffline() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.ready.then((r) => r.active?.postMessage({ type: "keep", url: window.location.pathname })).catch(() => {});
  }, []);
  return null;
}

/** Signing out also removes the lessons saved on this device. */
export function SignOutForm({ action, label }: { action: () => Promise<void>; label: string }) {
  return (
    <form action={action} onSubmit={() => { if ("caches" in window) void caches.delete("lessons-v1"); }}>
      <button className="min-h-11 text-margin underline underline-offset-4">{label}</button>
    </form>
  );
}
