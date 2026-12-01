import { sourceCount } from "./cluster";
import type { Story } from "./types";

const HOUR = 3_600_000;

/**
 * How much a story deserves the front: each newsroom covering it counts one,
 * a publisher's own lead tag (मुख्य समाचार, मेन स्टोरी, Cover) one and a
 * half, and every hour of age costs a quarter. So an event five newsrooms
 * covered keeps the top spot for most of a day, while a single report leads
 * only while it's fresh.
 */
function frontScore(story: Story, now: number) {
  const age = story.publishedAt ? Math.max(0, now - Date.parse(story.publishedAt)) / HOUR : 24;
  return sourceCount(story) + (story.featured ? 1.5 : 0) - age * 0.25;
}

/**
 * Top story: the best-scoring recent story with a photo.
 * Secondary: the next three with photos, each from a different newsroom.
 */
export function pickFront(stories: Story[], now: number) {
  const ranked = stories
    .slice(0, 60)
    .filter((s) => s.image)
    .map((story) => ({ story, score: frontScore(story, now) }))
    .sort((a, b) => b.score - a.score)
    .map((x) => x.story);

  const lead = ranked[0] ?? stories[0];
  const secondary: Story[] = [];
  const used = new Set(lead ? [lead.source] : []);
  for (const pass of ["distinct", "fill"] as const) {
    for (const s of ranked) {
      if (secondary.length === 3) break;
      if (s === lead || secondary.includes(s)) continue;
      if (pass === "distinct" && used.has(s.source)) continue;
      secondary.push(s);
      used.add(s.source);
    }
  }
  return { lead, secondary };
}

/**
 * Breaking: lead stories from the last two hours. RSS has no "breaking" flag,
 * so this relies on the publishers' own lead tags plus recency.
 */
export function pickBreaking(stories: Story[], now: number) {
  return stories
    .filter((s) => s.featured && s.publishedAt && !s.dateOnly && now - Date.parse(s.publishedAt) < 2 * HOUR)
    .slice(0, 8);
}
