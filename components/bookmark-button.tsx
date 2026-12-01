"use client";

import { toggleSaved, useSaved } from "@/lib/bookmarks";
import type { Story } from "@/lib/types";
import { useLocale } from "@/lib/use-locale";
import { Bookmark } from "./icons";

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
      <Bookmark className="size-[1.05rem]" fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
