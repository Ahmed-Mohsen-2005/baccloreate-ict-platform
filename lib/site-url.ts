import "server-only";
import { headers } from "next/headers";
import { serverEnv } from "@/lib/env";
import { publicSiteUrl } from "@/lib/site-address";

/** The address for links that leave the app (WhatsApp messages, QR codes): always the public site, never a preview copy. */
export const siteUrl = () => publicSiteUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL, serverEnv().NEXT_PUBLIC_SITE_URL);

/** The address this visitor is on. Google must send them back here: the sign-in cookie exists on no other address. */
export async function visitorOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  return host ? `${h.get("x-forwarded-proto") ?? "https"}://${host}` : siteUrl();
}
