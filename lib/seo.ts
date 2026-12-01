import type { Metadata } from "next";
import { editionPath, type Edition } from "./i18n";
import { site } from "./site";

/** Absolute site URL for canonical links, sitemap and structured data. */
// `||`, not `??`: Docker passes an unset build arg through as "".
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

/** hreflang alternates shared by every edition page. */
export const LANGUAGE_ALTERNATES = { en: "/en", ne: "/ne", "x-default": "/" };

const COPY: Record<Edition, { title: string; description: string; locale: string }> = {
  all: {
    title: `${site.name}: Nepal's headlines in one place`,
    description:
      "Nepali and English headlines from Onlinekhabar, Setopati, Ratopati, The Kathmandu Post and Nepali Times in one fast page, updated every 10 minutes.",
    locale: "en_US",
  },
  ne: {
    title: "नेपाल न्युज लाइभ: नेपालका ताजा समाचार एकै ठाउँमा",
    description:
      "अनलाइनखबर, सेतोपाटी र रातोपाटीका ताजा नेपाली समाचार एकै ठाउँमा, हरेक १० मिनेटमा अपडेट। विधा, स्रोत र खोजीसहित।",
    locale: "ne_NP",
  },
  en: {
    title: `English news from Nepal | ${site.name}`,
    description:
      "The latest English headlines from The Kathmandu Post, Nepali Times, Onlinekhabar English and Ratopati English, updated every 10 minutes.",
    locale: "en_US",
  },
};

export function editionMetadata(edition: Edition): Metadata {
  const { title, description, locale } = COPY[edition];
  const path = editionPath(edition);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path, languages: LANGUAGE_ALTERNATES },
    openGraph: {
      title,
      description,
      url: path,
      locale,
      alternateLocale: locale === "ne_NP" ? ["en_US"] : ["ne_NP"],
      // Set explicitly: a page-level openGraph object replaces the inherited image.
      images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: `${site.name}: नेपालका समाचार, एकै ठाउँमा` }],
    },
    twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image.png"] },
  };
}

/** schema.org description of the site for search engines. */
export function structuredData(edition: Edition) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: `${SITE_URL}${editionPath(edition)}`,
        name: site.name,
        description: COPY[edition].description,
        inLanguage: edition === "ne" ? "ne" : "en",
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: site.name,
        url: SITE_URL,
        logo: `${SITE_URL}/icons/icon-512.png`,
      },
    ],
  };
}
