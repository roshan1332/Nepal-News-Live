"use client";

import { useSaved } from "@/lib/bookmarks";
import { useLocale } from "@/lib/use-locale";
import { StoryCard } from "./story-card";

/** Stories saved on this device, newest first. Works offline. */
export function SavedList() {
  const saved = useSaved();
  const { locale, t } = useLocale();

  if (saved.length === 0) {
    return (
      <p lang={locale} className="max-w-lg border border-dashed border-line-strong px-6 py-10 text-muted">
        {t.savedEmpty}
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-y-5 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-12 lg:grid-cols-3 2xl:grid-cols-4">
      {saved.map((story) => (
        <StoryCard key={story.id} story={story} locale={locale} reveal={false} />
      ))}
    </div>
  );
}
