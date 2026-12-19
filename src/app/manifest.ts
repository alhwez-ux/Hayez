import type { MetadataRoute } from "next";
import { TAGLINE } from "@/lib/i18n";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: TAGLINE.ar,
    short_name: "حايز",
    description: `${TAGLINE.ar}. ${TAGLINE.en}.`,
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f4f7f7",
    theme_color: "#0C1C31",
    lang: "ar",
    dir: "rtl",
    categories: ["travel"],
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
