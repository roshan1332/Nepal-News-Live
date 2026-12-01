"use client";

import { useMemo, useSyncExternalStore } from "react";
import { CATEGORY_IDS, type CategoryId } from "./categories";
import { anchor, type Edition } from "./i18n";
import { SOURCES, type SourceId } from "./sources";

// Filters live in the URL query (?cat=sports&source=setopati&q=…) so a
// filtered view can be shared or bookmarked. The page itself stays static:
// the server renders the unfiltered list and the browser applies the query.
// Language is chosen by the edition page (/, /ne, /en), not a filter.

export type Filters = {
  cat: CategoryId | "all";
  source: SourceId | "all";
  q: string;
};

export const DEFAULT_FILTERS: Filters = { cat: "all", source: "all", q: "" };

const EVENT = "news:filters";

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

const getSearch = () => window.location.search;
const getServerSearch = () => "";

export function parseFilters(search: string): Filters {
  const params = new URLSearchParams(search);
  const cat = params.get("cat");
  const source = params.get("source");
  return {
    cat: CATEGORY_IDS.includes(cat as CategoryId) ? (cat as CategoryId) : "all",
    source: SOURCES.some((s) => s.id === source) ? (source as SourceId) : "all",
    q: (params.get("q") ?? "").slice(0, 100),
  };
}

export function filtersToQuery(filters: Partial<Filters>) {
  const params = new URLSearchParams();
  if (filters.cat && filters.cat !== "all") params.set("cat", filters.cat);
  if (filters.source && filters.source !== "all") params.set("source", filters.source);
  // Keep q exactly as typed (trailing space included) so the input never jumps.
  if (filters.q?.trim()) params.set("q", filters.q);
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function useFilters(): Filters {
  const search = useSyncExternalStore(subscribe, getSearch, getServerSearch);
  return useMemo(() => parseFilters(search), [search]);
}

export function setFilters(next: Partial<Filters>) {
  const merged = { ...parseFilters(window.location.search), ...next };
  let query = filtersToQuery(merged);
  // Keep a seasonal-theme preview (?theme=tihar) while filtering.
  const theme = new URLSearchParams(window.location.search).get("theme");
  if (theme) query += `${query ? "&" : "?"}theme=${encodeURIComponent(theme)}`;
  window.history.replaceState(window.history.state, "", `${window.location.pathname}${query}`);
  window.dispatchEvent(new Event(EVENT));
}

/** Scroll this edition's story list into view (header links, Trending topics, search). */
export function scrollToStories(edition: Edition) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById(anchor("stories", edition))?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}
