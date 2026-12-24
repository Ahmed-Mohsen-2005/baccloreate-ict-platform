import { zonedToUtc } from "@/lib/schedule";

/** Reads a datetime-local value as Cairo time, whatever the server's own time zone. */
export function cairoToIso(value: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  return m ? zonedToUtc(Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5]), "Africa/Cairo").toISOString() : null;
}

/** The reverse, to show a saved time inside a datetime-local field. */
export function isoToCairo(iso: string | null): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Cairo", dateStyle: "short", timeStyle: "short" }).format(new Date(iso)).replace(" ", "T");
}
