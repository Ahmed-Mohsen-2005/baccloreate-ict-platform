import type { MetadataRoute } from "next";
import { platformName } from "@/lib/brand";
import { getSiteSettings } from "@/lib/curriculum";
import messages from "@/messages/ar.json";

export const dynamic = "force-dynamic"; // the name comes from Settings

/** Lets a phone install the platform. It opens on the sign-in page, which sends a signed-in person to their own home. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const name = platformName(await getSiteSettings(), "ar", messages.meta.title);
  return {
    id: "/", name, short_name: name, description: messages.meta.description,
    lang: "ar", dir: "rtl", start_url: "/login", scope: "/", display: "standalone",
    background_color: "#edf1f8", theme_color: "#5b3dbf",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
