// The newsrooms we aggregate and their public RSS feeds. Shared by the server
// (fetching), the client (filters) and next.config.ts (image hosts), so keep
// this file free of server-only imports.

export type Lang = "ne" | "en";

export type SourceId =
  | "onlinekhabar"
  | "setopati"
  | "ratopati"
  | "khabarhub"
  | "himal-khabar"
  | "bbc-nepali"
  | "kathmandu-post"
  | "himalayan-times"
  | "nepali-times";

export type FeedConfig = {
  url: string;
  lang: Lang;
  /** Kathmandu Post's feed has no dates or images; read them from each article page. */
  enrichFromArticle?: boolean;
};

export type Source = {
  id: SourceId;
  name: string;
  short: string;
  nameNe: string;
  home: string;
  /** Dot colour used to tell sources apart at a glance. */
  color: string;
  feeds: FeedConfig[];
};

export const SOURCES: Source[] = [
  {
    id: "onlinekhabar",
    name: "Onlinekhabar",
    short: "Onlinekhabar",
    nameNe: "अनलाइनखबर",
    home: "https://www.onlinekhabar.com",
    color: "#4f8ff7",
    feeds: [
      { url: "https://www.onlinekhabar.com/feed", lang: "ne" },
      { url: "https://english.onlinekhabar.com/feed", lang: "en" },
    ],
  },
  {
    id: "setopati",
    name: "Setopati",
    short: "Setopati",
    nameNe: "सेतोपाटी",
    home: "https://www.setopati.com",
    color: "#e2a43b",
    feeds: [{ url: "https://www.setopati.com/feed", lang: "ne" }],
  },
  {
    id: "ratopati",
    name: "Ratopati",
    short: "Ratopati",
    nameNe: "रातोपाटी",
    home: "https://www.ratopati.com",
    color: "#e0607e",
    feeds: [
      { url: "https://www.ratopati.com/feed", lang: "ne" },
      { url: "https://english.ratopati.com/feed", lang: "en" },
    ],
  },
  {
    id: "khabarhub",
    name: "Khabarhub",
    short: "Khabarhub",
    nameNe: "खबरहब",
    home: "https://khabarhub.com",
    color: "#3bb8d9",
    feeds: [
      { url: "https://khabarhub.com/feed", lang: "ne" },
      { url: "https://english.khabarhub.com/feed", lang: "en" },
    ],
  },
  {
    id: "himal-khabar",
    name: "Himal Khabar",
    short: "Himal Khabar",
    nameNe: "हिमालखबर",
    home: "https://www.himalkhabar.com",
    color: "#c2a27c",
    feeds: [{ url: "https://www.himalkhabar.com/feed", lang: "ne" }],
  },
  {
    id: "bbc-nepali",
    name: "BBC News Nepali",
    short: "BBC Nepali",
    nameNe: "बीबीसी नेपाली",
    home: "https://www.bbc.com/nepali",
    color: "#f07c3a",
    feeds: [{ url: "https://feeds.bbci.co.uk/nepali/rss.xml", lang: "ne" }],
  },
  {
    id: "kathmandu-post",
    name: "The Kathmandu Post",
    short: "Kathmandu Post",
    nameNe: "काठमाडौं पोस्ट",
    home: "https://kathmandupost.com",
    color: "#3fbfa3",
    feeds: [{ url: "https://kathmandupost.com/rss", lang: "en", enrichFromArticle: true }],
  },
  {
    id: "himalayan-times",
    name: "The Himalayan Times",
    short: "Himalayan Times",
    nameNe: "द हिमालयन टाइम्स",
    home: "https://thehimalayantimes.com",
    color: "#7cbf4e",
    feeds: [{ url: "https://thehimalayantimes.com/rssFeed/15", lang: "en" }],
  },
  {
    id: "nepali-times",
    name: "Nepali Times",
    short: "Nepali Times",
    nameNe: "नेपाली टाइम्स",
    home: "https://nepalitimes.com",
    color: "#a184ee",
    feeds: [{ url: "https://nepalitimes.com/feed", lang: "en" }],
  },
];

export const SOURCE_BY_ID = Object.fromEntries(SOURCES.map((s) => [s.id, s])) as Record<SourceId, Source>;

export type Feed = FeedConfig & { key: string; source: SourceId };

/** One entry per feed URL, keyed like "ratopati-en". */
export const FEEDS: Feed[] = SOURCES.flatMap((s) =>
  s.feeds.map((f) => ({ ...f, key: `${s.id}-${f.lang}`, source: s.id })),
);

/**
 * Hosts whose images go through the Next.js image optimiser (resized, WebP).
 * Images from anywhere else are shown as-is, so a publisher moving to a new
 * CDN never breaks a card.
 */
export const IMAGE_HOSTS = [
  "www.onlinekhabar.com",
  "english.onlinekhabar.com",
  "www.setopati.com",
  "npcdn.ratopati.com",
  "rpcdn.ratopati.com",
  "assets-cdn.kathmandupost.com",
  "media.nepalitimes.com",
  "www.khabarhub.com",
  "english.khabarhub.com",
  "www.himalkhabar.com",
  "ichef.bbci.co.uk",
  "thehimalayantimes.com",
];

export function canOptimizeImage(url: string) {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === "https:" && IMAGE_HOSTS.includes(hostname);
  } catch {
    return false;
  }
}
