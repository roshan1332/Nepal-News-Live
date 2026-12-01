// Groups reports of the same event into one story. Two ways to match:
//
// 1. Same newsroom, other language: Onlinekhabar, Ratopati and Khabarhub run
//    English translations of their Nepali stories with the same photo, so an
//    identical image file links the pair.
// 2. Same language, different newsrooms: headlines (and, more lightly,
//    summaries) that share enough distinctive words, published within 36
//    hours of each other. "Distinctive" is TF-IDF: a word used by many stories
//    ("सरकार", "Nepal") counts for little, a name or place for a lot.
//
// Groups are merged greedily, strongest match first. A group never holds two
// stories from the same newsroom in the same language (a follow-up isn't a
// duplicate), and every same-language pair in it must resemble each other,
// so A~B and B~C can't chain unrelated A and C together.

import type { CategoryId } from "./categories";
import { terms } from "./text";
import type { Coverage, Story } from "./types";

const HOUR = 3_600_000;
const WINDOW = 36 * HOUR;
/** Similarity needed to join two stories (0–1). */
export const MATCH = 0.36;
/** Similarity every same-language pair in a group needs. */
const LINK = 0.22;
const MAX_GROUP = 10;

const STOPWORDS = new Set(
  [
    // English
    "a", "an", "the", "of", "to", "in", "on", "for", "at", "by", "with", "from", "as", "and", "or", "but", "is", "are",
    "was", "were", "be", "been", "being", "has", "have", "had", "it", "its", "this", "that", "these", "those", "after",
    "amid", "over", "into", "about", "against", "says", "said", "say", "will", "would", "can", "could", "may", "new",
    "more", "than", "up", "out", "not", "no", "his", "her", "their", "they", "he", "she", "we", "you", "i", "how", "why",
    "what", "who", "when", "where", "s", "also", "all", "its", "our", "us", "via", "under", "before", "while", "still",
    // Nepali (stemmed by terms(), like the text they're compared with)
    "र", "तथा", "पनि", "नै", "त", "वा", "भने", "भन्दै", "भन्छन्", "भन्छ", "बताए", "गर्न", "गर्ने", "गरेको", "गरेका",
    "गरे", "गर्‍यो", "गरियो", "गरिएको", "गर्दै", "गरी", "गर्नुपर्छ", "गर्नु", "हुने", "हुँदै", "हुन", "भएको", "भएका", "भए",
    "भयो", "भएपछि", "छ", "छन्", "छैन", "थियो", "थिए", "हो", "होइन", "यो", "त्यो", "यस", "उक्त", "ती", "के", "किन",
    "कसरी", "कहाँ", "लागि", "अनुसार", "बारे", "साथ", "साथै", "जना", "एक", "दुई", "अब", "अझै", "आज", "नयाँ", "अहिले",
    "दिए", "दिने", "दियो", "लिए", "पुगे", "सक्छ", "सक्ने", "रहेको", "रहेका", "गएको", "आएको", "जारी", "माग",
  ].flatMap(terms),
);

type Doc = { story: Story; time: number | null; vector: Map<string, number> };

function words(text: string) {
  return terms(text).filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

/** Unit-length TF-IDF vectors; headline words count twice. */
function vectorize(stories: Story[]): Doc[] {
  const counts = stories.map((s) => {
    const tf = new Map<string, number>();
    for (const w of words(s.title)) tf.set(w, (tf.get(w) ?? 0) + 2);
    for (const w of words(s.snippet)) tf.set(w, (tf.get(w) ?? 0) + 1);
    return tf;
  });

  const df = new Map<string, number>();
  for (const tf of counts) for (const w of tf.keys()) df.set(w, (df.get(w) ?? 0) + 1);

  const n = stories.length;
  return stories.map((story, i) => {
    const vector = new Map<string, number>();
    let norm = 0;
    for (const [w, tf] of counts[i]) {
      const weight = Math.sqrt(tf) * Math.log(1 + n / df.get(w)!);
      vector.set(w, weight);
      norm += weight * weight;
    }
    norm = Math.sqrt(norm) || 1;
    for (const [w, v] of vector) vector.set(w, v / norm);
    return { story, time: story.publishedAt ? Date.parse(story.publishedAt) : null, vector };
  });
}

function cosine(a: Map<string, number>, b: Map<string, number>) {
  const [small, large] = a.size < b.size ? [a, b] : [b, a];
  let dot = 0;
  for (const [w, v] of small) dot += v * (large.get(w) ?? 0);
  return dot;
}

/** "…/uploads/2026/12/pm-oli-meeting-768x512.jpg" → "pm-oli-meeting". */
function imageKey(url: string | null): string | null {
  if (!url) return null;
  try {
    const file = new URL(url).pathname.split("/").pop() ?? "";
    const key = decodeURIComponent(file)
      .toLowerCase()
      .replace(/\.(?:jpe?g|png|webp|gif|avif)$/, "")
      .replace(/-(?:\d+x\d+|scaled|thumb|thumbnail|large|medium)$/g, "");
    // Short or generic names ("1.jpg", "default.png") say nothing.
    return key.length >= 6 && !/default|placeholder|logo/.test(key) ? key : null;
  } catch {
    return null;
  }
}

type Pair = { a: number; b: number; score: number };

/** Candidate matches between stories, strongest first. Exported for tuning. */
export function scorePairs(stories: Story[]) {
  const docs = vectorize(stories);
  const pairs: Pair[] = [];

  // 1. Same photo, same newsroom, other language.
  const byImage = new Map<string, number[]>();
  docs.forEach((d, i) => {
    const key = imageKey(d.story.image);
    if (key) byImage.set(`${d.story.source}|${key}`, [...(byImage.get(`${d.story.source}|${key}`) ?? []), i]);
  });
  for (const members of byImage.values()) {
    // Exactly one story per language; more means a stock photo.
    if (members.length !== 2) continue;
    const [a, b] = members;
    const [da, db] = [docs[a], docs[b]];
    if (da.story.lang === db.story.lang) continue;
    if (da.time !== null && db.time !== null && Math.abs(da.time - db.time) > WINDOW) continue;
    pairs.push({ a, b, score: 1 });
  }

  // 2. Similar words, same language, different newsrooms.
  for (let a = 0; a < docs.length; a++) {
    for (let b = a + 1; b < docs.length; b++) {
      const [da, db] = [docs[a], docs[b]];
      if (da.story.lang !== db.story.lang || da.story.source === db.story.source) continue;
      if (da.time === null || db.time === null || Math.abs(da.time - db.time) > WINDOW) continue;
      const score = cosine(da.vector, db.vector);
      if (score >= MATCH) pairs.push({ a, b, score });
    }
  }

  pairs.sort((x, y) => y.score - x.score);
  const similarity = (a: number, b: number) => cosine(docs[a].vector, docs[b].vector);
  return { docs, pairs, similarity };
}

/** Groups of story indexes, each group listed in input order. */
export function findGroups(stories: Story[]): number[][] {
  const { docs, pairs, similarity } = scorePairs(stories);
  const groupOf = docs.map((_, i) => i);
  const members = new Map(docs.map((_, i) => [i, [i]]));

  for (const { a, b } of pairs) {
    const [ga, gb] = [groupOf[a], groupOf[b]];
    if (ga === gb) continue;
    const [ma, mb] = [members.get(ga)!, members.get(gb)!];
    if (ma.length + mb.length > MAX_GROUP) continue;

    const desks = new Set(ma.map((i) => `${docs[i].story.source}|${docs[i].story.lang}`));
    if (mb.some((i) => desks.has(`${docs[i].story.source}|${docs[i].story.lang}`))) continue;

    const coherent = ma.every((i) =>
      mb.every((j) => docs[i].story.lang !== docs[j].story.lang || similarity(i, j) >= LINK),
    );
    if (!coherent) continue;

    for (const j of mb) groupOf[j] = ga;
    members.set(ga, [...ma, ...mb].sort((x, y) => x - y));
    members.delete(gb);
  }
  return [...members.values()];
}

/**
 * One story per event, newest first. The card shows the version in the
 * language most newsrooms used (ties: the language of the latest report),
 * preferring one with a photo; every other report is listed in `also`.
 */
export function groupStories(stories: Story[]): Story[] {
  const grouped = findGroups(stories).map((indexes) => {
    const group = indexes.map((i) => stories[i]);
    if (group.length === 1) return group[0];

    const time = (s: Story) => (s.publishedAt ? Date.parse(s.publishedAt) : 0);
    const byNewest = [...group].sort((x, y) => time(y) - time(x));
    const perLang = { ne: 0, en: 0 };
    for (const s of group) perLang[s.lang]++;
    const lang = perLang.ne === perLang.en ? byNewest[0].lang : perLang.ne > perLang.en ? "ne" : "en";

    const lead = byNewest
      .filter((s) => s.lang === lang)
      .sort((x, y) => Number(!!y.image) - Number(!!x.image) || Number(y.featured) - Number(x.featured) || time(y) - time(x))[0];

    const also: Coverage[] = byNewest
      .filter((s) => s !== lead)
      .map(({ id, url, title, source, lang, publishedAt }) => ({ id, url, title, source, lang, publishedAt }));

    return {
      ...lead,
      category: deskOf(group),
      featured: group.some((s) => s.featured),
      tags: [...new Set(group.flatMap((s) => s.tags))].slice(0, 6),
      also,
    };
  });

  return grouped.sort((x, y) => (y.publishedAt ? Date.parse(y.publishedAt) : 0) - (x.publishedAt ? Date.parse(x.publishedAt) : 0));
}

/** The desk most reports were filed under; a specific desk beats "national" on a tie. */
function deskOf(group: Story[]): CategoryId {
  const votes = new Map<CategoryId, number>();
  for (const s of group) votes.set(s.category, (votes.get(s.category) ?? 0) + 1);
  return [...votes].sort((x, y) => y[1] - x[1] || Number(x[0] === "national") - Number(y[0] === "national"))[0][0];
}

/** Distinct newsrooms that reported a story (including its own). */
export function sourceCount(story: Story) {
  return new Set([story.source, ...(story.also ?? []).map((c) => c.source)]).size;
}
