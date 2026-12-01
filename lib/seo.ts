import type { Metadata } from "next";
import { editionPath, type Edition } from "./i18n";
import { site } from "./site";

/**
 * Absolute site URL for canonical links, share images, sitemap and structured
 * data. Defaults to the production domain, so a build never advertises
 * localhost; set NEXT_PUBLIC_SITE_URL to serve from a custom domain.
 */
// `||`, not `??`: Docker passes an unset build arg through as "".
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || site.url).replace(/\/$/, "");

/** hreflang alternates shared by every edition page. */
export const LANGUAGE_ALTERNATES = { en: "/en", ne: "/ne", "x-default": "/" };

const COPY: Record<Edition, { title: string; description: string; locale: string }> = {
  all: {
    title: `${site.name}: Nepal's headlines in one place`,
    description:
      "Nepali and English headlines from Onlinekhabar, Setopati, BBC Nepali, The Kathmandu Post and five more newsrooms, grouped by story and updated every 10 minutes.",
    locale: "en_US",
  },
  ne: {
    title: "नेपाल न्युज लाइभ: नेपालका ताजा समाचार एकै ठाउँमा",
    description:
      "अनलाइनखबर, सेतोपाटी, रातोपाटी, बीबीसी नेपाली, खबरहब र हिमालखबरका ताजा समाचार एकै ठाउँमा, हरेक १० मिनेटमा अपडेट। विधा, स्रोत र खोजीसहित।",
    locale: "ne_NP",
  },
  en: {
    title: `English news from Nepal | ${site.name}`,
    description:
      "The latest English headlines from The Kathmandu Post, The Himalayan Times, Nepali Times, Onlinekhabar, Ratopati and Khabarhub, updated every 10 minutes.",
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

/** Title, description, canonical URL and share card for a plain page such as /about. */
export function pageMetadata(path: string, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${title} · ${site.name}`,
      description,
      url: path,
      images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: `${site.name}: नेपालका समाचार, एकै ठाउँमा` }],
    },
    twitter: { card: "summary_large_image", title: `${title} · ${site.name}`, description, images: ["/opengraph-image.png"] },
  };
}

/** Plain pages listed in the sitemap and footer. */
export const INFO_PAGES = [
  { path: "/about", label: "About", labelNe: "हाम्रो बारेमा" },
  { path: "/privacy", label: "Privacy", labelNe: "गोपनीयता" },
  { path: "/contact", label: "Contact", labelNe: "सम्पर्क" },
] as const;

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
