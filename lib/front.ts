import type { Story } from "./types";

const HOUR = 3_600_000;

/**
 * Top story: the newest story a publisher flagged as a lead (मुख्य समाचार,
 * मेन स्टोरी, Cover) that has a photo; then any recent story with a photo.
 * Secondary: three more with photos, each from a different newsroom.
 */
export function pickFront(stories: Story[]) {
  const recent = stories.slice(0, 60);
  const lead = recent.find((s) => s.featured && s.image) ?? recent.find((s) => s.image) ?? stories[0];

  const secondary: Story[] = [];
  const used = new Set(lead ? [lead.source] : []);
  const pool = recent.filter((s) => s.id !== lead?.id && s.image);
  for (const pass of ["featured", "any", "fill"] as const) {
    for (const s of pool) {
      if (secondary.length === 3) break;
      if (secondary.includes(s)) continue;
      if (pass !== "fill" && used.has(s.source)) continue;
      if (pass === "featured" && !s.featured) continue;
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
