"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CATEGORIES } from "@/lib/categories";
import { useSaved } from "@/lib/bookmarks";
import { filtersToQuery, scrollToStories, useFilters } from "@/lib/filters";
import { anchor, EDITIONS, editionPath, localDigits } from "@/lib/i18n";
import { useLocale } from "@/lib/use-locale";
import { FilterLink } from "./filter-link";

const deskLink =
  "block rounded-full px-3 py-1.5 font-serif text-[0.95rem] text-muted transition-colors hover:bg-surface hover:text-ink";

/** Desk shortcuts: Nepali labels on the Nepali edition, English elsewhere. */
export function DeskNav({ className = "", scroll = false }: { className?: string; scroll?: boolean }) {
  const { locale, t } = useLocale();
  return (
    <nav aria-label={t.desks} className={className}>
      <ul className={scroll ? "no-scrollbar flex overflow-x-auto" : "flex items-center"}>
        {CATEGORIES.map((c) => (
          <li key={c.id} className="shrink-0">
            <FilterLink filter={{ cat: c.id }} className={deskLink} lang={locale} title={locale === "ne" ? c.en : c.ne}>
              {locale === "ne" ? c.ne : c.en}
            </FilterLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** All / नेपाली / English: each edition is its own static page. */
export function EditionSwitch({ className = "" }: { className?: string }) {
  const { edition, t } = useLocale();
  const filters = useFilters();
  const pathname = usePathname();
  // Keep the desk and source when switching; a search in one language rarely fits the other.
  const keep = pathname === editionPath(edition) ? filtersToQuery({ cat: filters.cat, source: filters.source }) : "";

  return (
    <nav aria-label={t.edition} className={`flex shrink-0 rounded-full border border-line p-0.5 ${className}`}>
      {EDITIONS.map((e) => {
        const active = e.id === edition && pathname === e.path;
        return (
          <Link
            key={e.id}
            href={`${e.path}${keep}`}
            // Most readers stay in one edition; don't spend their data preloading the others.
            prefetch={false}
            lang={e.lang}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-3 py-1 text-[0.8125rem] font-medium transition-colors ${
              active ? "bg-ink text-bg" : "text-muted hover:text-ink"
            }`}
          >
            {e.label}
          </Link>
        );
      })}
    </nav>
  );
}

const iconButton =
  "relative grid size-9 place-items-center rounded-full text-ink transition-colors hover:bg-surface";

/** Jumps to the search box (opening the front page first if needed). */
export function SearchButton() {
  const { edition, t } = useLocale();
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label={t.search}
      title={t.search}
      className={iconButton}
      onClick={() => {
        const input = document.getElementById(anchor("story-search", edition)) as HTMLInputElement | null;
        if (!input) {
          router.push(`${editionPath(edition)}#${anchor("stories", edition)}`);
          return;
        }
        scrollToStories(edition);
        input.focus({ preventScroll: true });
      }}
    >
      <svg aria-hidden viewBox="0 0 24 24" className="size-[1.1rem]" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
        <circle cx="11" cy="11" r="6.5" />
        <path d="m20 20-4.2-4.2" />
      </svg>
    </button>
  );
}

/** Saved stories, with a count once there are any. */
export function SavedLink() {
  const count = useSaved().length;
  const { locale, t } = useLocale();
  return (
    <Link href="/saved" aria-label={`${t.savedTitle} (${count})`} title={t.savedTitle} className={iconButton}>
      <svg aria-hidden viewBox="0 0 24 24" className="size-[1.05rem]" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round">
        <path d="M6.5 3.75h11a.75.75 0 0 1 .75.75v15.6a.4.4 0 0 1-.64.32L12 16.25l-5.61 4.17a.4.4 0 0 1-.64-.32V4.5a.75.75 0 0 1 .75-.75Z" />
      </svg>
      {count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 grid min-w-4 place-items-center rounded-full bg-accent px-1 text-[0.625rem] leading-4 font-semibold text-accent-ink tabular-nums">
          {localDigits(count, locale)}
        </span>
      )}
    </Link>
  );
}
