import { searchable } from "./text";
import type { Story } from "./types";

// "Trending" without analytics: the topics the most stories are about, across
// the most newsrooms, in the last 24 hours. Topic candidates come from
// publisher tags (रास्वपा, Sandeep Lamichhane…) and names in English
// headlines; each candidate is then matched against every story, so a tag
// used by one newsroom also counts the others' coverage of it.

export type TrendingTopic = {
  label: string;
  stories: Story[];
  sources: number;
};

const DAY = 86_400_000;

// Too broad to be a "topic" on a Nepali news site.
const GENERIC = new Set([
  "nepal", "nepali", "nepalese", "kathmandu", "government", "govt", "prime minister", "pm", "minister",
  "india", "china", "the", "a", "an", "new", "this", "that", "why", "how", "what", "after", "amid",
  "year", "years", "day", "week", "month", "today", "house", "people", "country", "national",
  "january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december",
  "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
  "नेपाल", "नेपाली", "सरकार", "काठमाडौं", "प्रधानमन्त्री", "मन्त्री", "भारत", "चीन", "वर्ष", "आज",
]);

const isLatin = (value: string) => /^[\x20-\x7e]+$/.test(value);

/** Names in a sentence-case English headline ("Sheikh Hasina", "Nepal Rastra Bank"). */
function namesIn(title: string): string[] {
  const words = title.replace(/[‘’“”"]/g, " ").split(/\s+/).filter(Boolean);
  const capitalised = words.filter((w) => /^[A-Z][a-z]/.test(w)).length;
  // Title Case headlines capitalise everything, so capitals say nothing.
  if (words.length > 3 && capitalised / words.length > 0.6) return [];

  const names: string[] = [];
  let run: string[] = [];
  const flush = (start: number) => {
    // A single capitalised first word is just the start of the sentence.
    if (run.length > 1 || (run.length === 1 && start > 0)) names.push(run.join(" "));
    run = [];
  };
  let runStart = 0;
  words.forEach((raw, i) => {
    const word = raw.replace(/^[^\w]+|[^\w]+$/g, "").replace(/'s$/, "");
    if (/^[A-Z][A-Za-z-]+$/.test(word) || /^[A-Z]{2,}$/.test(word)) {
      if (run.length === 0) runStart = i;
      run.push(word);
      if (run.length === 3) flush(runStart);
    } else {
      flush(runStart);
    }
  });
  flush(runStart);
  // A lone capitalised word ("House", "Paudel") is too ambiguous; keep full names.
  return names.filter((n) => n.includes(" "));
}

/**
 * Publisher tags worth treating as topics. Lower-case single English words
 * ("electricity", "education") are subject labels rather than news topics.
 */
function usableTag(tag: string) {
  if (!isLatin(tag)) return true;
  return tag.includes(" ") || /^[A-Z]/.test(tag);
}

function titleCase(label: string) {
  return isLatin(label) && label === label.toLowerCase()
    ? label.replace(/\b[a-z]/g, (c) => c.toUpperCase())
    : label;
}

export function computeTrending(stories: Story[], now: number, limit = 8): TrendingTopic[] {
  const recent = stories.filter((s) => s.publishedAt && now - Date.parse(s.publishedAt) < DAY);
  if (recent.length < 6) return [];

  // Candidate topics, keyed by their normalised form; remember how each was written.
  const candidates = new Map<string, Map<string, number>>();
  const add = (label: string) => {
    const key = searchable(label).replace(/\s+/g, " ").trim();
    if (key.length < 3 || GENERIC.has(key)) return;
    const forms = candidates.get(key) ?? new Map<string, number>();
    forms.set(label, (forms.get(label) ?? 0) + 1);
    candidates.set(key, forms);
  };
  for (const s of recent) {
    s.tags.filter(usableTag).forEach(add);
    if (s.lang === "en") namesIn(s.title).forEach(add);
  }

  const texts = recent.map((s) => ({ story: s, text: searchable(`${s.title} ${s.snippet} ${s.tags.join(" ")}`) }));

  const topics: (TrendingTopic & { ids: Set<string>; score: number })[] = [];
  for (const [key, forms] of candidates) {
    const pattern = isLatin(key) ? new RegExp(`\\b${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`) : null;
    const matched = texts.filter(({ text }) => (pattern ? pattern.test(text) : text.includes(key))).map((t) => t.story);
    // Needs real coverage (several newsrooms, or one newsroom running it
    // repeatedly), but not so much that it's a generic word.
    if (matched.length < 3 || matched.length > recent.length * 0.35) continue;
    const sources = new Set(matched.map((s) => s.source)).size;
    if (sources < 2 && matched.length < 4) continue;
    const label = [...forms].sort((a, b) => b[1] - a[1])[0][0];
    topics.push({
      label: titleCase(label),
      stories: matched,
      sources,
      ids: new Set(matched.map((s) => s.id)),
      score: matched.length + 1.5 * (sources - 1),
    });
  }

  // Strongest first; drop near-duplicates ("राष्ट्रिय खेलकुद" vs "दशौँ राष्ट्रिय खेलकुद").
  topics.sort((a, b) => b.score - a.score || a.label.length - b.label.length);
  const picked: typeof topics = [];
  for (const topic of topics) {
    const duplicate = picked.some((p) => {
      let shared = 0;
      for (const id of topic.ids) if (p.ids.has(id)) shared++;
      return shared / Math.min(p.ids.size, topic.ids.size) >= 0.6;
    });
    if (!duplicate) picked.push(topic);
    if (picked.length === limit) break;
  }

  return picked.map(({ label, stories, sources }) => ({ label, stories, sources }));
}
