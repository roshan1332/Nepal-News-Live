// Parsing and cleanup for RSS 2.0 / Atom feeds. Pure functions: no fetching,
// no caching, so they're easy to test against saved feed files.

import { createHash } from "node:crypto";
import { XMLParser } from "fast-xml-parser";
import type { CategoryId } from "./categories";
import type { Feed, SourceId } from "./sources";
import { searchable } from "./text";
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
  const plain = plainText(html).replace(/The post .{0,300}? appeared first on .{0,120}?\.?$/i, "").trim();
  // Publishers often cut their own summaries; remember so we can say so.
  const clipped = /(?:\[(?:…|\.\.\.)\]|…|\.{3})$/.test(plain);
  let t = plain
    .replace(/\s*\[(?:…|\.\.\.)\]$/, "")
    .replace(/\s*(?:…|\.{3})$/, "")
    .trim();

  // Drop datelines such as "१५ मंसिर, काठमाडौं ।", "सुर्खेत ।" or "Kathmandu, December 1".
  if (lang === "ne") {
    const danda = t.indexOf("।");
    const head = t.slice(0, danda);
    if (danda > 0 && danda <= 30 && head.split(/\s+/).length <= 4) t = t.slice(danda + 1).trim();
  } else {
    t = t.replace(new RegExp(`^[A-Z][A-Za-z .'-]{1,30},\\s*(?:${MONTHS})[a-z]*\\.?\\s+\\d{1,2}\\s*(?:[-–—:|]\\s*)?`), "");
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

// Checked in order; the first desk with a matching word wins. Keywords are
// compared as whole words, so "विश्व" (world) doesn't match "विश्वविद्यालय".
const RULES: [CategoryId, string[]][] = [
  ["opinion", ["ब्लग", "विचार", "सम्पादकीय", "अन्तर्वार्ता", "दृष्टिकोण", "opinion", "editorial", "editorials", "column", "columns", "interview", "interviews", "blog", "analysis", "comment"]],
  ["sports", ["खेलकुद", "खेल", "क्रिकेट", "फुटबल", "sports", "sport", "cricket", "football"]],
  ["world", ["अन्तर्राष्ट्रिय", "विश्व", "international", "world"]],
  ["business", ["बिजनेस", "विजनेश", "बिजनेश", "अर्थ", "अर्थनीति", "अर्थतन्त्र", "आर्थिक", "बैंक", "बैंकिङ", "बिमा", "शेयर", "बजार", "व्यापार", "economy", "business", "money", "market", "banking", "finance", "kinmel"]],
  ["entertainment", ["मनोरञ्जन", "गीत", "संगीत", "फिल्म", "चलचित्र", "कला", "साहित्य", "entertainment", "art", "arts", "culture", "movie", "movies", "books", "music", "lifestyle", "film"]],
];

const LEAD_TAGS = /मेन स्टोरी|प्रमुख समाचार|मुख्य समाचार|^cover$|main story|top story/i;

// Words that mark a category as a section ("राष्ट्रिय समाचार", "बिजनेस विशेष",
// "खेलकुद - Home") rather than a topic ("रास्वपा", "Sandeep Lamichhane").
const SECTION_WORDS = new Set([
  "समाचार", "विशेष", "प्रमुख", "होम", "home", "cover", "ब्लग", "blog", "news",
  "समाज", "राजनीति", "शिक्षा", "स्वास्थ्य", "प्रवास", "society", "politics", "national",
  "disaster", "health", "education", "reform", "nepal", "नेपाल",
]);
const DESK_WORDS = new Set(RULES.flatMap(([, keywords]) => keywords));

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
    if (source === "kathmandu-post") return parts.slice(0, 1);
    if (source === "setopati") return parts.filter((p) => !/^\d+$/.test(p));
  } catch {
    // ignore malformed URLs
  }
  return [];
}

export function classify(categories: string[], source: SourceId, url: string): CategoryId {
  const tokens = new Set([...categories, ...urlSections(source, url)].flatMap(words));
  for (const [id, keywords] of RULES) {
    if (keywords.some((k) => tokens.has(k))) return id;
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
    category: classify(raw.categories, feed.source, url),
    featured: raw.categories.some((c) => LEAD_TAGS.test(c.trim())),
    tags: topicTags(raw.categories),
  };
}
