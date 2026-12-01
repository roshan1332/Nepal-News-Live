import type { CategoryId } from "./categories";
import type { Lang, SourceId } from "./sources";

export type Story = {
  /** Short hash of the article URL. */
  id: string;
  /** Link to the original article on the publisher's site. */
  url: string;
  title: string;
  /** Plain-text summary, trimmed to a couple of lines. */
  snippet: string;
  image: string | null;
  /** ISO timestamp, or null when the publisher gives no date at all. */
  publishedAt: string | null;
  /** True when only the day is known (no time of day). */
  dateOnly: boolean;
  source: SourceId;
  lang: Lang;
  category: CategoryId;
  /** Flagged as a lead story by the publisher's own categories. */
  featured: boolean;
  /** Publisher topic tags (people, parties, events), used for Trending. */
  tags: string[];
  /** Other reports of the same event (other newsrooms, or this one in the other language). */
  also?: Coverage[];
};

/** A report of the same event, shown on the lead story's card. */
export type Coverage = {
  id: string;
  url: string;
  title: string;
  source: SourceId;
  lang: Lang;
  publishedAt: string | null;
};

export type FeedResult = {
  key: string;
  source: SourceId;
  ok: boolean;
  stories: Story[];
  fetchedAt: number;
  error?: string;
};

export type NewsSnapshot = {
  stories: Story[];
  /** Feeds that failed and had no earlier copy to fall back on. */
  failed: { key: string; source: SourceId }[];
  /** Most recent successful fetch, for the "updated" label. */
  updatedAt: number | null;
};
