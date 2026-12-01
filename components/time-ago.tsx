"use client";

import { useNow } from "@/lib/clock";
import { formatDay, formatLong, formatRelative, formatShort } from "@/lib/format";
import { useLocale } from "@/lib/use-locale";

/**
 * Server HTML shows an absolute time ("1 Dec, 14:05"), which stays correct
 * however long the page is cached. The browser then switches to relative
 * time ("12m ago" / "१२ मिनेट अघि") and keeps it current. Stories with only
 * a known day show the day.
 */
export function TimeAgo({
  iso,
  dateOnly = false,
  className,
}: {
  iso: string | null;
  dateOnly?: boolean;
  className?: string;
}) {
  const now = useNow();
  const { locale } = useLocale();
  if (!iso) return null;
  if (dateOnly) {
    return (
      <time dateTime={iso.slice(0, 10)} className={className}>
        {formatDay(iso, locale)}
      </time>
    );
  }
  return (
    <time dateTime={iso} title={formatLong(iso, locale)} className={className}>
      {now ? formatRelative(iso, now, locale) : formatShort(iso, locale)}
    </time>
  );
}
