"use client";

import * as Dialog from "@radix-ui/react-dialog";
import QRCode from "qrcode";
import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Term } from "@/components/term";
import { Button } from "@/components/ui";
import type { ClassActions } from "./types";

const ROTATE_EVERY_MS = 60_000;

/**
 * The teacher's check-in board: a 4-digit code and a QR that carry the same code and rotate every minute.
 * Online groups read the code from the screen share; in-person groups scan the QR. The QR is drawn
 * in the browser (no request to any QR service).
 */
export function CheckinPanel({ sessionId, checkinUrl, actions, onRunning }: { sessionId: string; checkinUrl: string; actions?: ClassActions; onRunning: (running: boolean) => void }) {
  const t = useTranslations("teacher.attendance");
  const [code, setCode] = useState<string | null>(null);
  const [svg, setSvg] = useState("");
  const [error, setError] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const running = code !== null;

  const rotate = useCallback(async () => {
    const sample = { ok: true as const, code: String(Math.floor(Math.random() * 10000)).padStart(4, "0") };
    const res = await (actions ? actions.rotateCode(sessionId) : Promise.resolve(sample)).catch(() => ({ ok: false as const }));
    setError(!res.ok);
    if (!res.ok) return;
    setCode(res.code);
    setSeconds(ROTATE_EVERY_MS / 1000);
    setSvg(await QRCode.toString(`${checkinUrl}?code=${res.code}`, { type: "svg", margin: 1, errorCorrectionLevel: "M" }));
  }, [sessionId, checkinUrl, actions]);

  useEffect(() => {
    onRunning(running);
    if (!running) return;
    const tick = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    const rotateTimer = setInterval(() => void rotate(), ROTATE_EVERY_MS);
    return () => {
      clearInterval(tick);
      clearInterval(rotateTimer);
    };
  }, [running, rotate, onRunning]);

  const stop = async () => {
    const { ok } = actions ? await actions.stopCode(sessionId).catch(() => ({ ok: false })) : { ok: true };
    setError(!ok);
    if (!ok) return; // the code still works for students, so keep showing it
    setCode(null);
    setSvg("");
  };

  const board = (big: boolean) => (
    <div className={`flex flex-wrap items-center ${big ? "justify-center gap-[6vmin]" : "gap-5"}`}>
      <div aria-live="polite">
        <span className="block text-sm text-pencil">{t("code")}</span>
        <span className={`block font-display font-extrabold leading-tight tracking-[0.08em] ${big ? "text-[26vmin]" : "text-5xl"}`}><Term>{code}</Term></span>
        <span className="block text-sm text-pencil" aria-live="off">{t("rotatesIn", { seconds })}</span>
      </div>
      {svg && <div role="img" aria-label={t("qrLabel")} className={`rounded-[var(--radius-control)] bg-white p-1 [&>svg]:size-full ${big ? "size-[56vmin]" : "size-36"}`} dangerouslySetInnerHTML={{ __html: svg }} />}
    </div>
  );

  return (
    <section aria-labelledby="checkin-title" className="v2-glass p-5">
      <h2 id="checkin-title" className="text-lg font-extrabold">{t("checkin")}</h2>
      {!code && <p className="mt-1 text-pencil">{t("checkinHint")}</p>}
      {error && <p role="alert" className="mt-2 font-semibold text-margin">{t("saveFailed")}</p>}
      {code && <div className="mt-3">{board(false)}</div>}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {!code && <Button type="button" onClick={() => void rotate()}>{t("startCheckin")}</Button>}
        {code && (
          <Dialog.Root>
            <Dialog.Trigger asChild><Button type="button">{t("showBig")}</Button></Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Content aria-describedby={undefined} className="domain-cipher fixed inset-0 z-50 grid place-content-center overflow-auto bg-paper p-4 text-ink">
                <Dialog.Title className="mb-[2vmin] text-center text-2xl font-extrabold">{t("bigTitle")}</Dialog.Title>
                {board(true)}
                <Dialog.Close className="mx-auto mt-[3vmin] min-h-12 px-4 font-semibold underline underline-offset-4">{t("closeBig")}</Dialog.Close>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        )}
        {code && <Button type="button" variant="quiet" onClick={() => void stop()}>{t("stopCheckin")}</Button>}
      </div>
    </section>
  );
}
