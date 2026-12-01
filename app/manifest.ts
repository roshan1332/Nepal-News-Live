import type { MetadataRoute } from "next";
import { site, themeColors } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: site.name,
    short_name: "Nepal News",
    description: site.description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: themeColors.dark,
    theme_color: themeColors.dark,
    lang: "en",
    categories: ["news"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "नेपाली समाचार", short_name: "नेपाली", url: "/ne", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "English news", short_name: "English", url: "/en", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Saved stories", short_name: "Saved", url: "/saved", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
