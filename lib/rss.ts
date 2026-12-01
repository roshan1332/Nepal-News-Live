// Parsing and cleanup for RSS 2.0 / Atom feeds. Pure functions: no fetching,
// no caching, so they're easy to test against saved feed files.

import { createHash } from "node:crypto";
import { XMLParser } from "fast-xml-parser";
import type { CategoryId } from "./categories";
import type { Feed, Lang, SourceId } from "./sources";
import { searchable, terms } from "./text";
import type { Story } from "./types";

export type RawItem = {
  title: string;
  link: string;
  description: string;
  content: string;
  pubDate: string;
  categories: string[];
  image: string | null;
};

const ARRAY_TAGS = new Set(["item", "entry", "category", "media:thumbnail", "media:content", "enclosure"]);

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: true,
  isArray: (name) => ARRAY_TAGS.has(name),
});

type Node = Record<string, unknown>;

/** Text content of a parsed node, whatever shape the parser gave it. */
function text(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return text(value[0]);
  if (typeof value === "object") return text((value as Node)["#text"]);
  return "";
}

function asArray(value: unknown): unknown[] {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

/** Object nodes only (elements with attributes or children). */
function list(value: unknown): Node[] {
  return asArray(value).filter((v): v is Node => typeof v === "object" && v !== null);
}

export function parseFeed(xml: string): RawItem[] {
  const doc = parser.parse(xml) as Node;
  const rss = doc.rss as Node | undefined;
  const channel = (rss?.channel ?? (doc["rdf:RDF"] as Node | undefined)) as Node | undefined;
  const items = channel?.item ?? (doc["rdf:RDF"] as Node | undefined)?.item;
  if (items) return list(items).map(rssItem);

  const entries = (doc.feed as Node | undefined)?.entry;
  if (entries) return list(entries).map(atomEntry);

  throw new Error("Response is not an RSS or Atom feed");
}

function rssItem(item: Node): RawItem {
  const content = text(item["content:encoded"]);
  const description = text(item.description);
  const guid = item.guid;
  const guidIsLink =
    typeof guid === "object" && guid !== null && (guid as Node)["@_isPermaLink"] !== "false";

  return {
    title: text(item.title),
    link: text(item.link) || (guidIsLink ? text(guid) : ""),
    description,
    content,
    pubDate: text(item.pubDate) || text(item["dc:date"]) || text(item.published) || text(item.updated),
    categories: asArray(item.category).map(text).filter(Boolean),
    image: findImage(item, content, description),
  };
}

function atomEntry(entry: Node): RawItem {
  const links = list(entry.link);
  const href =
    links.find((l) => !l["@_rel"] || l["@_rel"] === "alternate")?.["@_href"] ?? links[0]?.["@_href"];
  const content = text(entry.content);
  const description = text(entry.summary);
  return {
    title: text(entry.title),
    link: typeof href === "string" ? href : "",
    description,
    content,
    pubDate: text(entry.published) || text(entry.updated),
    categories: list(entry.category)
      .map((c) => (typeof c["@_term"] === "string" ? c["@_term"] : text(c)))
      .filter(Boolean),
    image: findImage(entry, content, description),
  };
}

const IMAGE_EXT = /\.(?:jpe?g|png|webp|gif|avif)(?:[?#]|$)/i;

function findImage(item: Node, content: string, description: string): string | null {
  const attr = (n: Node | undefined, name: string) => (typeof n?.[name] === "string" ? (n[name] as string) : "");

  const thumb = list(item["media:thumbnail"]).map((n) => attr(n, "@_url")).find(Boolean);
  if (thumb) return thumb;

  const media = list(item["media:content"]).find((n) => {
    const type = attr(n, "@_type");
    return attr(n, "@_medium") === "image" || type.startsWith("image/") || IMAGE_EXT.test(attr(n, "@_url"));
  });
  if (media) return attr(media, "@_url");

  const group = item["media:group"] as Node | undefined;
  const groupThumb = group ? list(group["media:thumbnail"]).map((n) => attr(n, "@_url")).find(Boolean) : "";
  if (groupThumb) return groupThumb;

  const enclosure = list(item.enclosure).find((n) => attr(n, "@_type").startsWith("image/") || IMAGE_EXT.test(attr(n, "@_url")));
  if (enclosure) return attr(enclosure, "@_url");

  // Onlinekhabar uses a non-standard <image>URL</image> element.
  const custom = text(item.image);
  if (/^https?:\/\//.test(custom)) return custom;

  for (const html of [content, description]) {
    const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (match) return match[1];
  }
  return null;
}

// ── Normalising ──────────────────────────────────────────────────────────

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—",
  lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", laquo: "«", raquo: "»", middot: "·", bull: "•",
};

export function decodeEntities(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : match;
    }
    return ENTITIES[code.toLowerCase()] ?? match;
  });
}

export function plainText(html: string): string {
  return decodeEntities(
    html
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<br\s*\/?>|<\/p>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[​﻿]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const MONTHS = "Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec";

export function makeSnippet(html: string, lang: "ne" | "en", max = 170): string {
  // The Himalayan Times sends "Key Takeaways:<tab>point<tab>point": make the
  // points sentences.
  const takeaways = /^\s*Key takeaways?\s*:\s*/i;
  const source = takeaways.test(html) ? html.replace(takeaways, "").replace(/([^\s.!?:])\s*\t\s*/g, "$1. ") : html;
  const plain = plainText(source).replace(/The post .{0,300}? appeared first on .{0,120}?\.?$/i, "").trim();
  // Publishers often cut their own summaries; remember so we can say so.
  const clipped = /(?:\[(?:…|\.\.\.)\]|…|\.{3})$/.test(plain);
  let t = plain
    .replace(/\s*\[(?:…|\.\.\.)\]$/, "")
    .replace(/\s*(?:…|\.{3})$/, "")
    .trim();

  // Drop datelines such as "१५ मंसिर, काठमाडौं ।", "काठमाडौँ– ", "सुर्खेत ।",
  // "Kathmandu, December 1" or "KATHMANDU:".
  if (lang === "ne") {
    const end = /।|\s?[–—](?=\s)|\s-(?=\s)/.exec(t);
    if (end && end.index > 0 && end.index <= 30 && t.slice(0, end.index).trim().split(/\s+/).length <= 4) {
      t = t.slice(end.index + end[0].length).trim();
    }
  } else {
    t = t
      .replace(new RegExp(`^[A-Z][A-Za-z .'-]{1,30},\\s*(?:${MONTHS})[a-z]*\\.?\\s+\\d{1,2}\\s*(?:[-–—:|]\\s*)?`), "")
      .replace(/^[A-Z][A-Z .'-]{2,30}(?:\s*\([A-Za-z]+\))?\s*[:–—-]\s+/, "");
  }

  const out = truncate(t, max);
  return clipped && !out.endsWith("…") ? `${out.replace(/[\s,;:–—।-]+$/, "")}…` : out;
}

/** Cut at a word boundary so Devanagari clusters are never split. */
export function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  const cut = value.lastIndexOf(" ", max);
  const head = (cut > max * 0.5 ? value.slice(0, cut) : value.slice(0, max)).replace(/[\s,;:–—।-]+$/, "");
  return `${head}…`;
}

// ── Categories ───────────────────────────────────────────────────────────

// A story's desk comes from the publisher's own sections when they name one
// (categories, or the URL path for some sites). Otherwise the headline
// decides, and failing that it's national news.

// Publisher sections. Checked in order; the first desk with a matching word
// wins. Compared as whole words, so "विश्व" (world) doesn't match "विश्वविद्यालय".
const SECTION_RULES: [CategoryId, string[]][] = [
  ["opinion", ["ब्लग", "विचार", "सम्पादकीय", "अन्तर्वार्ता", "दृष्टिकोण", "opinion", "editorial", "editorials", "column", "columns", "interview", "interviews", "blog", "analysis", "comment"]],
  ["sports", ["खेलकुद", "खेल", "क्रिकेट", "फुटबल", "sports", "sport", "cricket", "football"]],
  ["world", ["अन्तर्राष्ट्रिय", "विश्व", "international", "world"]],
  ["business", ["बिजनेस", "विजनेश", "बिजनेश", "अर्थ", "अर्थनीति", "अर्थतन्त्र", "आर्थिक", "बैंक", "बैंकिङ", "बिमा", "शेयर", "सेयर", "बजार", "व्यापार", "economy", "business", "money", "market", "markets", "banking", "finance", "kinmel"]],
  ["entertainment", ["मनोरञ्जन", "जीवनशैली", "गीत", "संगीत", "फिल्म", "चलचित्र", "कला", "साहित्य", "entertainment", "art", "arts", "culture", "movie", "movies", "books", "music", "lifestyle", "film"]],
];

// Headline words for stories whose publisher gave no section (BBC Nepali,
// The Himalayan Times' "Nepal" page) or only a generic one ("समाचार", "News").
// Specific words only: "खेल" (game) or "match" are too often figurative.
const HEADLINE_RULES: [CategoryId, string[]][] = [
  ["opinion", ["editorial", "सम्पादकीय"]],
  ["sports", [
    "cricket", "football", "futsal", "t20", "t20i", "odi", "world cup", "olympic", "olympics", "medal", "medals",
    "athlete", "athletes", "marathon", "volleyball", "basketball", "badminton", "tennis", "golf", "boxing",
    "taekwondo", "karate", "wrestling", "kabaddi", "anfa", "fifa", "icc", "premier league", "champions league",
    "national games", "tournament", "goalkeeper", "cup",
    "कप", "क्रिकेट", "फुटबल", "फुटसल", "खेलाडी", "खेलकुद", "विश्वकप", "ओलम्पिक", "पदक", "म्याराथन", "भलिबल",
    "बास्केटबल", "ब्याडमिन्टन", "टेनिस", "गल्फ", "बक्सिङ", "तेक्वान्दो", "कराते", "कुस्ती", "कबड्डी", "एन्फा",
    "प्रिमियर लिग", "टी२०", "टी-२०",
  ]],
  ["entertainment", [
    "film", "films", "movie", "movies", "actor", "actress", "singer", "song", "songs", "album", "concert",
    "bollywood", "hollywood", "box office", "celebrity", "miss nepal", "music video", "trailer", "cinema", "oscar", "oscars", "grammy",
    "फिल्म", "चलचित्र", "अभिनेता", "अभिनेत्री", "नायिका", "गायक", "गायिका", "गीत", "संगीत", "एल्बम", "कन्सर्ट",
    "बलिउड", "हलिउड", "कलाकार", "मिस नेपाल", "ट्रेलर", "सिनेमा", "म्युजिक भिडियो",
  ]],
  ["business", [
    "nepse", "stock", "stocks", "share market", "rupee", "inflation", "remittance", "remittances", "bank", "banks",
    "banking", "interest rate", "interest rates", "loan", "loans", "lending", "deposit", "deposits", "budget", "tax", "taxes",
    "vat", "revenue", "gdp", "economy", "economic", "investment", "investor", "investors", "export", "exports", "import",
    "imports", "trade", "tariff", "tariffs", "ipo", "insurance", "nrb", "monetary", "fiscal", "petrol", "diesel",
    "lpg", "gold", "forex", "foreign exchange", "company", "companies", "industry", "industries", "entrepreneur",
    "startup", "startups", "tourism", "hydropower", "price", "prices",
    "सेयर", "शेयर", "नेप्से", "बजेट", "राजस्व", "कर", "भ्याट", "ब्याज", "ब्याजदर", "कर्जा", "ऋण", "निक्षेप", "बैंक",
    "बैंकिङ", "बिमा", "विप्रेषण", "रेमिट्यान्स", "मुद्रास्फीति", "महँगी", "मूल्यवृद्धि", "अर्थतन्त्र", "अर्थमन्त्री",
    "अर्थ मन्त्रालय", "लगानीकर्ता", "निर्यात", "आयात", "व्यापार", "व्यापारी", "उद्योग", "उद्योगी", "उद्यमी",
    "सुन", "चाँदी", "पेट्रोल", "डिजेल", "इन्धन", "ग्यास", "आईपीओ", "कम्पनी", "पर्यटन", "पर्यटक", "डलर",
    "विदेशी मुद्रा", "जलविद्युत", "भाउ",
  ]],
  // Far-off places and people only: headlines about China or India are
  // usually about Nepal, even when they don't say so. Nepali headlines only:
  // English sites without sections are home-news feeds, where "US climber
  // found dead at Mera Peak" is a Nepal story.
  ["world", [
    "अमेरिका", "अमेरिकी", "ट्रम्प", "युक्रेन", "रुस", "रुसी", "पुटिन", "इजरायल", "गाजा", "हमास", "प्यालेस्टाइन",
    "इरान", "पाकिस्तान", "बंगलादेश", "श्रीलंका", "अफगानिस्तान", "तालिबान", "म्यानमार", "जापान", "कोरिया",
    "युरोप", "बेलायत", "फ्रान्स", "जर्मनी", "क्यानडा", "अष्ट्रेलिया", "नेटो",
  ]],
];

// A headline naming Nepal is Nepal's news, whatever else it mentions.
const NEPAL_WORDS = ["नेपाल", "नेपाली", "काठमाडौं"];

/** Keywords as comparable phrases: " बैंक ", " world cup ". */
const phrases = (keywords: string[]) => keywords.map((k) => ` ${terms(k).join(" ")} `);
const SECTIONS = SECTION_RULES.map(([desk, keywords]) => [desk, phrases(keywords)] as const);
const HEADLINES = HEADLINE_RULES.map(([desk, keywords]) => [desk, phrases(keywords)] as const);
const NEPAL = phrases(NEPAL_WORDS);

const LEAD_TAGS = /मेन स्टोरी|प्रमुख समाचार|मुख्य समाचार|^cover$|main story|top story/i;

// Words that mark a category as a section ("राष्ट्रिय समाचार", "बिजनेस विशेष",
// "खेलकुद - Home") rather than a topic ("रास्वपा", "Sandeep Lamichhane").
const SECTION_WORDS = new Set(
  [
    "समाचार", "विशेष", "प्रमुख", "होम", "home", "cover", "ब्लग", "blog", "news",
    "समाज", "राजनीति", "शिक्षा", "स्वास्थ्य", "प्रवास", "society", "politics", "national",
    "disaster", "health", "education", "reform", "nepal", "नेपाल",
  ].map(searchable),
);
const DESK_WORDS = new Set(SECTION_RULES.flatMap(([, keywords]) => keywords.map(searchable)));

/** Publisher tags that name a topic, not a section. At most six per story. */
function topicTags(categories: string[]): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const raw of categories) {
    const tag = raw.replace(/\s+/g, " ").trim();
    const key = searchable(tag);
    const tagWords = words(tag);
    if (!tag || seen.has(key) || LEAD_TAGS.test(tag)) continue;
    if (tagWords.some((w) => SECTION_WORDS.has(w))) continue;
    if (tagWords.length === 1 && DESK_WORDS.has(tagWords[0])) continue;
    seen.add(key);
    tags.push(tag);
    if (tags.length === 6) break;
  }
  return tags;
}

function words(value: string) {
  return searchable(value).split(/[\s\-/|(),.:;]+/).filter(Boolean);
}

/** URL sections that reliably name a desk (other sites put title slugs there). */
function urlSections(source: SourceId, url: string): string[] {
  try {
    const parts = new URL(url).pathname.split("/").filter(Boolean);
    if (source === "kathmandu-post" || source === "himalayan-times") return parts.slice(0, 1);
    if (source === "setopati") return parts.filter((p) => !/^\d+$/.test(p));
  } catch {
    // ignore malformed URLs
  }
  return [];
}

const hasAny = (text: string, keys: readonly string[]) => keys.some((k) => text.includes(k));

export function classify(categories: string[], source: SourceId, url: string, title = "", lang: Lang = "ne"): CategoryId {
  // Each section on its own, padded, so phrases never span two of them.
  const sections = [...categories, ...urlSections(source, url)].map((s) => ` ${terms(s.replace(/-/g, " ")).join(" ")} `).join("|");
  for (const [desk, keys] of SECTIONS) {
    if (hasAny(sections, keys)) return desk;
  }

  // "National", "News", "समाचार" or nothing: the headline may say more.
  const headline = ` ${terms(title).join(" ")} `;
  for (const [desk, keys] of HEADLINES) {
    if (!hasAny(headline, keys)) continue;
    if (desk === "world" && (lang !== "ne" || hasAny(headline, NEPAL))) continue;
    return desk;
  }
  return "national";
}

// ── Story ────────────────────────────────────────────────────────────────

function absolute(url: string | null, base: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(decodeEntities(url.trim()), base);
    if (parsed.protocol === "http:") parsed.protocol = "https:";
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function parseDate(value: string, now: number): string | null {
  const time = Date.parse(value.trim());
  if (Number.isNaN(time)) return null;
  // Guard against feeds with wrong time zones putting stories in the future.
  return new Date(Math.min(time, now)).toISOString();
}

export function normalize(raw: RawItem, feed: Feed, now: number): Story | null {
  const url = absolute(raw.link, "https://example.invalid/");
  const title = plainText(raw.title);
  if (!url || url.includes("example.invalid") || !title) return null;

  return {
    id: createHash("sha1").update(url).digest("hex").slice(0, 12),
    url,
    title,
    snippet: makeSnippet(raw.description || raw.content, feed.lang),
    image: absolute(raw.image, url),
    publishedAt: parseDate(raw.pubDate, now),
    dateOnly: false,
    source: feed.source,
    lang: feed.lang,
    category: classify(raw.categories, feed.source, url, title, feed.lang),
    featured: raw.categories.some((c) => LEAD_TAGS.test(c.trim())),
    tags: topicTags(raw.categories),
  };
}
