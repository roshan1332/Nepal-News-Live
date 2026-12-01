"use client";

import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CATEGORIES, type CategoryId } from "@/lib/categories";
import { DEFAULT_FILTERS, setFilters, useFilters, type Filters } from "@/lib/filters";
import { formatClock } from "@/lib/format";
import { anchor, localDigits, type Edition, type Locale } from "@/lib/i18n";
import { useScrollReveal } from "@/lib/reveal";
import { SOURCE_BY_ID, SOURCES } from "@/lib/sources";
import { searchable } from "@/lib/text";
import type { Story } from "@/lib/types";
import { useLocale } from "@/lib/use-locale";
import { SectionHeading } from "./section-heading";
import { StoryCard } from "./story-card";

// Small first page: these cards sit below the fold, and every one costs
// hydration time on a mid-range phone. "Show more" adds the rest.
const PAGE_SIZE = 12;

const TABS: { id: Filters["cat"]; en: string; ne: string }[] = [{ id: "all", en: "All", ne: "सबै" }, ...CATEGORIES];

export function NewsExplorer({
  stories,
  updatedAt,
  edition,
}: {
  stories: Story[];
  updatedAt: number | null;
  /** From the server, not the URL: a hidden previous page must keep its own ids. */
  edition: Edition;
}) {
  const filters = useFilters();
  const { locale, t } = useLocale();
  const ids = {
    section: anchor("stories", edition),
    title: anchor("stories-title", edition),
    search: anchor("story-search", edition),
    results: anchor("story-results", edition),
  };

  // The input updates instantly; the URL catches up after a short pause.
  const [draft, setDraft] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const query = draft ?? filters.q;
  const deferredQuery = useDeferredValue(query);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onSearch = (value: string) => {
    setDraft(value);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setFilters({ q: value });
      setDraft(null);
    }, 300);
  };

  const clearAll = () => {
    window.clearTimeout(timer.current);
    setDraft(null);
    setFilters(DEFAULT_FILTERS);
  };

  // A grouped story is found by any of its reports: their headlines and newsrooms.
  const index = useMemo(
    () =>
      stories.map((story) => {
        const reports = [story, ...(story.also ?? [])];
        const sources = new Set(reports.map((r) => r.source));
        const names = [...sources].map((id) => `${SOURCE_BY_ID[id].name} ${SOURCE_BY_ID[id].nameNe}`);
        return {
          story,
          sources,
          text: searchable(`${reports.map((r) => r.title).join(" ")} ${story.snippet} ${story.tags.join(" ")} ${names.join(" ")}`),
        };
      }),
    [stories],
  );

  const { matches, counts } = useMemo(() => {
    const terms = searchable(deferredQuery).split(/\s+/).filter(Boolean);
    const base = index.filter(
      ({ sources, text }) => (filters.source === "all" || sources.has(filters.source)) && terms.every((term) => text.includes(term)),
    );
    const counts: Record<string, number> = { all: base.length };
    for (const { story } of base) counts[story.category] = (counts[story.category] ?? 0) + 1;
    const matches = (filters.cat === "all" ? base : base.filter(({ story }) => story.category === filters.cat)).map((x) => x.story);
    return { matches, counts };
  }, [index, deferredQuery, filters.source, filters.cat]);

  // Only offer newsrooms that actually have stories in this edition.
  const sources = useMemo(() => SOURCES.filter((s) => index.some((entry) => entry.sources.has(s.id))), [index]);

  const filtered = filters.cat !== "all" || filters.source !== "all" || query.trim() !== "";
  const listKey = `${filters.cat}|${filters.source}|${deferredQuery.trim()}`;

  return (
    <section id={ids.section} aria-labelledby={ids.title} className="wrap scroll-mt-14 pt-12 lg:pt-16">
      <SectionHeading
        id={ids.title}
        title={t.storiesTitle}
        note={updatedAt ? t.updated(formatClock(updatedAt, locale)) : undefined}
        locale={locale}
      />

      <div className="mt-5">
        <label className="group relative block w-full lg:max-w-md">
          <span className="sr-only">{t.search}</span>
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
          >
            <circle cx="11" cy="11" r="6.5" />
            <path d="m20 20-4.2-4.2" />
          </svg>
          <input
            id={ids.search}
            type="search"
            value={query}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={t.searchPlaceholder}
            enterKeyHint="search"
            autoComplete="off"
            className="h-12 w-full rounded-full border border-line-strong bg-elevated pr-4 pl-11 text-[1rem] text-ink placeholder:text-muted focus:border-ink focus:outline-none"
          />
        </label>
      </div>

      <div role="group" aria-label={t.sourceFilter} className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <Chip pressed={filters.source === "all"} onClick={() => setFilters({ source: "all" })} lang={locale}>
          {t.allSources}
        </Chip>
        {sources.map((s) => (
          <Chip key={s.id} pressed={filters.source === s.id} onClick={() => setFilters({ source: filters.source === s.id ? "all" : s.id })}>
            <span className="size-1.5 rounded-full" style={{ background: s.color }} aria-hidden />
            {s.short}
          </Chip>
        ))}
      </div>

      <CategoryTabs active={filters.cat} counts={counts} locale={locale} label={t.desks} controls={ids.results} />

      <div className="flex items-baseline justify-between gap-4 pt-6 pb-6 sm:pt-8">
        <p lang={locale} className="kicker text-muted" aria-live="polite">
          {t.storyCount(matches.length)}
          {query.trim() && (
            <>
              {" · "}“<span className="normal-case">{query.trim()}</span>”
            </>
          )}
        </p>
        {filtered && (
          <button type="button" onClick={clearAll} lang={locale} className="kicker text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
            {t.clearFilters}
          </button>
        )}
      </div>

      {matches.length > 0 ? (
        <StoryList key={listKey} id={ids.results} stories={matches} locale={locale} showMore={t.showMore} left={t.left} />
      ) : (
        <div lang={locale} className="border border-dashed border-line-strong px-6 py-16 text-center">
          <p className="font-serif text-2xl">{t.noMatch}</p>
          <p className="mt-2 text-muted">{t.noMatchHint}</p>
          <button
            type="button"
            onClick={clearAll}
            className="mt-6 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-bg transition-opacity hover:opacity-85"
          >
            {t.clearFilters}
          </button>
        </div>
      )}
    </section>
  );
}

function Chip({ pressed, onClick, children, lang }: { pressed: boolean; onClick: () => void; children: ReactNode; lang?: string }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      lang={lang}
      className={`flex min-h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-[0.8125rem] font-medium whitespace-nowrap transition-colors ${
        pressed ? "border-ink bg-ink text-bg" : "border-line-strong text-ink-soft hover:border-ink hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

/** Sticky desk tabs with a sliding underline and live counts. */
function CategoryTabs({
  active,
  counts,
  locale,
  label,
  controls,
}: {
  active: Filters["cat"];
  counts: Record<string, number>;
  locale: Locale;
  label: string;
  controls: string;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());

  useLayoutEffect(() => {
    const list = listRef.current;
    const bar = barRef.current;
    const button = buttons.current.get(active);
    const inner = button?.firstElementChild as HTMLElement | null;
    if (!list || !bar || !button || !inner) return;

    const place = () => {
      bar.style.width = `${inner.offsetWidth}px`;
      bar.style.transform = `translateX(${button.offsetLeft + inner.offsetLeft}px)`;
    };
    place();
    requestAnimationFrame(() => bar.setAttribute("data-ready", ""));
    list.scrollTo({ left: Math.max(0, button.offsetLeft - (list.clientWidth - button.offsetWidth) / 2), behavior: "smooth" });

    const observer = new ResizeObserver(place);
    observer.observe(list);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [active]);

  const select = (id: Filters["cat"]) => setFilters({ cat: id });

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = TABS.findIndex((t) => t.id === active);
    const next =
      event.key === "ArrowRight" ? (index + 1) % TABS.length
      : event.key === "ArrowLeft" ? (index - 1 + TABS.length) % TABS.length
      : event.key === "Home" ? 0
      : event.key === "End" ? TABS.length - 1
      : -1;
    if (next < 0) return;
    event.preventDefault();
    select(TABS[next].id);
    buttons.current.get(TABS[next].id)?.focus();
  };

  return (
    <div className="sticky top-14 z-30 -mx-4 mt-6 border-b border-line bg-bg/85 px-4 backdrop-blur-xl backdrop-saturate-150 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
      <div ref={listRef} role="tablist" aria-label={label} onKeyDown={onKeyDown} className="no-scrollbar relative flex overflow-x-auto">
        {TABS.map((tab) => {
          const selected = tab.id === active;
          const count = counts[tab.id as CategoryId | "all"] ?? 0;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                if (el) buttons.current.set(tab.id, el);
                else buttons.current.delete(tab.id);
              }}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={controls}
              tabIndex={selected ? 0 : -1}
              onClick={() => select(tab.id)}
              className={`min-h-12 shrink-0 px-3.5 pt-3 pb-3 transition-colors duration-300 first:pl-0 sm:px-4 ${
                selected ? "text-ink" : "text-muted hover:text-ink"
              } ${count === 0 && !selected ? "opacity-50" : ""}`}
            >
              <span className="flex items-baseline gap-1.5">
                <span lang="ne" className="font-serif text-[1.02rem] font-medium sm:text-[1.12rem]">
                  {tab.ne}
                </span>
                {locale === "en" && <span className="text-[0.8125rem]">{tab.en}</span>}
                <span className="text-[0.75rem] text-muted tabular-nums">{localDigits(count, locale)}</span>
              </span>
            </button>
          );
        })}
        <span
          ref={barRef}
          aria-hidden
          className="pointer-events-none absolute bottom-0 left-0 h-[2px] w-0 bg-accent data-[ready]:transition-[transform,width] data-[ready]:duration-500 data-[ready]:ease-out-expo"
        />
      </div>
    </div>
  );
}

/** The story grid, a page at a time. Remounted (via key) whenever filters change. */
function StoryList({
  id,
  stories,
  locale,
  showMore,
  left,
}: {
  id: string;
  stories: Story[];
  locale: Locale;
  showMore: string;
  left: (n: number) => string;
}) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const gridRef = useRef<HTMLDivElement>(null);
  useScrollReveal(gridRef, limit);

  const shown = stories.slice(0, limit);
  const remaining = stories.length - shown.length;

  return (
    <>
      <div ref={gridRef} id={id} role="tabpanel" className="grid grid-cols-1 gap-y-5 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-12 lg:grid-cols-3 2xl:grid-cols-4">
        {shown.map((story) => (
          <StoryCard key={story.id} story={story} locale={locale} />
        ))}
      </div>
      {remaining > 0 && (
        <div className="mt-12 flex justify-center">
          <button
            type="button"
            onClick={() => setLimit((n) => n + PAGE_SIZE)}
            lang={locale}
            className="group inline-flex min-h-12 items-center gap-2.5 rounded-full border border-line-strong px-6 py-3 text-sm font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-bg"
          >
            {showMore}
            <span className="kicker text-muted tabular-nums transition-colors group-hover:text-bg/70">{left(remaining)}</span>
          </button>
        </div>
      )}
    </>
  );
}
