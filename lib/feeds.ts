import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";
import { normalize, parseFeed } from "./rss";
import { FEEDS } from "./sources";
import type { FeedResult, NewsSnapshot, Story } from "./types";

/** Each feed is refreshed at most this often. */
export const REFRESH_SECONDS = 600;

// Twelve feeds: 25 each is plenty, and keeps the page (which carries every
// story for instant search) light.
const MAX_PER_FEED = 25;
const MAX_RESPONSE_BYTES = 3_000_000;
const ARTICLE_CONCURRENCY = 6;
const USER_AGENT = "NepalNewsLive/1.0 (RSS reader)";
const FEED_BY_KEY = Object.fromEntries(FEEDS.map((f) => [f.key, f]));

/**
 * One feed, cached across requests. A good result is served for
 * REFRESH_SECONDS, then refreshed in the background on the next visit (nobody
 * waits on a publisher's server). A failure is cached for about a minute so a
 * down site isn't hit on every page view.
 */
async function fetchFeed(key: string): Promise<FeedResult> {
  "use cache";
  cacheTag("feeds", `feed:${key}`);

  const feed = FEED_BY_KEY[key];
  const now = Date.now();

  try {
    const xml = await fetchText(feed.url, "application/rss+xml, application/atom+xml, application/xml;q=0.9, */*;q=0.5", 10_000);
    const parsed = dedupe(parseFeed(xml).map((raw) => normalize(raw, feed, now))).slice(0, MAX_PER_FEED);
    const stories = feed.enrichFromArticle ? await enrichFromArticles(parsed, now) : parsed;

    // stale ≥ 5 minutes is what lets the stories ship in the route's App Shell,
    // so client-side navigations to the homepage render instantly.
    cacheLife({ stale: 300, revalidate: REFRESH_SECONDS, expire: 86_400 });
    return { key, source: feed.source, ok: true, stories, fetchedAt: now };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[feeds] skipped ${key}: ${message}`);
    cacheLife("minutes");
    return { key, source: feed.source, ok: false, stories: [], fetchedAt: now, error: message };
  }
}

// Last successful copy of each feed, so a failed refresh shows slightly older
// headlines instead of a gap.
const lastGood = new Map<string, FeedResult>();

async function loadFeed(key: string): Promise<FeedResult> {
  try {
    const result = await fetchFeed(key);
    if (result.ok) {
      lastGood.set(key, result);
      return result;
    }
    return lastGood.get(key) ?? result;
  } catch (err) {
    // Never let one feed take the page down.
    const fallback: FeedResult = {
      key,
      source: FEED_BY_KEY[key].source,
      ok: false,
      stories: [],
      fetchedAt: 0,
      error: err instanceof Error ? err.message : String(err),
    };
    return lastGood.get(key) ?? fallback;
  }
}

/** Every story from every feed, newest first. Deduplicated per request. */
export const getNews = cache(async (): Promise<NewsSnapshot> => {
  const results = await Promise.all(FEEDS.map((f) => loadFeed(f.key)));
  const stories = dedupe(results.flatMap((r) => r.stories)).sort(newestFirst);
  const fetched = results.filter((r) => r.ok).map((r) => r.fetchedAt);

  return {
    stories,
    failed: results.filter((r) => !r.ok).map((r) => ({ key: r.key, source: r.source })),
    updatedAt: fetched.length ? Math.max(...fetched) : null,
  };
});

// ── Article pages (Kathmandu Post) ───────────────────────────────────────

type ArticleMeta = { image: string | null; publishedAt: string | null; dateOnly: boolean };

/** Image and publish time from an article page. Fetched once, kept for days. */
async function getArticleMeta(url: string): Promise<ArticleMeta> {
  "use cache";
  try {
    const html = await fetchText(url, "text/html", 8_000);
    cacheLife("days");
    return readArticleMeta(html);
  } catch {
    cacheLife("minutes");
    return { image: null, publishedAt: null, dateOnly: true };
  }
}

async function enrichFromArticles(stories: Story[], now: number): Promise<Story[]> {
  return mapLimit(stories, ARTICLE_CONCURRENCY, async (story) => {
    const meta = await getArticleMeta(story.url);
    const fromUrl = dateFromUrl(story.url);
    const metaTime = meta.publishedAt ? new Date(Math.min(Date.parse(meta.publishedAt), now)).toISOString() : null;

    return {
      ...story,
      image: story.image ?? meta.image,
      publishedAt: story.publishedAt ?? metaTime ?? fromUrl,
      dateOnly: story.publishedAt ? false : metaTime ? meta.dateOnly : fromUrl !== null,
    };
  });
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const NPT_OFFSET_MS = (5 * 60 + 45) * 60_000;

/** A wall-clock time in Kathmandu as an ISO timestamp. */
function nepalTime(year: number, month: number, day: number, hour = 0, minute = 0) {
  return new Date(Date.UTC(year, month - 1, day, hour, minute) - NPT_OFFSET_MS).toISOString();
}

function readArticleMeta(html: string): ArticleMeta {
  const meta = (name: string) =>
    html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]+content=["']([^"']+)["']`, "i"))?.[1] ??
    html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${name}["']`, "i"))?.[1] ??
    null;

  const image = meta("og:image");

  const iso = meta("article:published_time") ?? html.match(/"datePublished"\s*:\s*"([^"]+)"/)?.[1];
  if (iso && !Number.isNaN(Date.parse(iso))) {
    return { image, publishedAt: new Date(iso).toISOString(), dateOnly: false };
  }

  // Kathmandu Post prints "Published at : December 1, 2026" and
  // "Updated at : December 1, 2026 10:09" (Nepal time).
  const stamp = /([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/;
  const published = html.match(new RegExp(`Published at\\s*:\\s*${stamp.source}`));
  const updated = html.match(new RegExp(`Updated at\\s*:\\s*${stamp.source}`));
  if (published) {
    const month = MONTHS.indexOf(published[1].slice(0, 3).toLowerCase()) + 1;
    const [year, day] = [Number(published[3]), Number(published[2])];
    if (month > 0) {
      if (published[4]) {
        return { image, publishedAt: nepalTime(year, month, day, Number(published[4]), Number(published[5])), dateOnly: false };
      }
      // Same-day update time is the closest thing to a posting time on the page.
      if (updated?.[4] && updated[1] === published[1] && updated[2] === published[2] && updated[3] === published[3]) {
        return { image, publishedAt: nepalTime(year, month, day, Number(updated[4]), Number(updated[5])), dateOnly: false };
      }
      return { image, publishedAt: nepalTime(year, month, day), dateOnly: true };
    }
  }
  return { image, publishedAt: null, dateOnly: true };
}

/** "/world/2026/12/01/slug" → that day in Kathmandu. */
function dateFromUrl(url: string): string | null {
  const match = url.match(/\/(\d{4})\/(\d{1,2})\/(\d{1,2})\//);
  return match ? nepalTime(Number(match[1]), Number(match[2]), Number(match[3])) : null;
}

// ── Helpers ──────────────────────────────────────────────────────────────

async function fetchText(url: string, accept: string, timeoutMs: number): Promise<string> {
  const res = await fetch(url, {
    headers: { "user-agent": USER_AGENT, accept },
    signal: AbortSignal.timeout(timeoutMs),
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if (Number(res.headers.get("content-length")) > MAX_RESPONSE_BYTES) throw new Error("Response too large");
  const body = await res.text();
  if (body.length > MAX_RESPONSE_BYTES) throw new Error("Response too large");
  return body;
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

function dedupe(items: (Story | null)[]): Story[] {
  const seen = new Set<string>();
  return items.filter((s): s is Story => {
    if (!s || seen.has(s.id)) return false;
    seen.add(s.id);
    return true;
  });
}

function newestFirst(a: Story, b: Story) {
  const ta = a.publishedAt ? Date.parse(a.publishedAt) : 0;
  const tb = b.publishedAt ? Date.parse(b.publishedAt) : 0;
  return tb - ta;
}
