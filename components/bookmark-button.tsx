"use client";

import { toggleSaved, useSaved } from "@/lib/bookmarks";
import type { Story } from "@/lib/types";
import { useLocale } from "@/lib/use-locale";

/** Save / unsave a story. Sits above the card's stretched link. */
export function BookmarkButton({ story, className = "" }: { story: Story; className?: string }) {
  const saved = useSaved().some((s) => s.id === story.id);
  const { t } = useLocale();

  return (
    <button
      type="button"
      onClick={() => toggleSaved(story)}
      aria-pressed={saved}
      aria-label={saved ? t.unsave : t.save}
      title={saved ? t.unsave : t.save}
      className={`relative z-10 grid size-9 shrink-0 place-items-center rounded-full transition-colors ${
        saved ? "text-accent" : "text-muted hover:bg-surface hover:text-ink"
      } ${className}`}
    >
      <svg viewBox="0 0 24 24" aria-hidden className="size-[1.05rem]" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round">
        <path d="M6.5 3.75h11a.75.75 0 0 1 .75.75v15.6a.4.4 0 0 1-.64.32L12 16.25l-5.61 4.17a.4.4 0 0 1-.64-.32V4.5a.75.75 0 0 1 .75-.75Z" />
      </svg>
    </button>
  );
}
