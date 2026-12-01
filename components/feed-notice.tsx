import { strings, type Locale } from "@/lib/i18n";
import { SOURCE_BY_ID } from "@/lib/sources";
import type { NewsSnapshot } from "@/lib/types";

/** Slim note naming any feed that was skipped. The rest of the page carries on. */
export function FeedNotice({ failed, locale }: { failed: NewsSnapshot["failed"]; locale: Locale }) {
  if (failed.length === 0) return null;
  const t = strings[locale];

  const names = [
    ...new Set(
      failed.map(({ key, source }) => {
        const s = SOURCE_BY_ID[source];
        // Name the edition when a newsroom has more than one feed.
        return s.feeds.length > 1 ? `${s.short} (${key.endsWith("-en") ? "English" : "नेपाली"})` : s.short;
      }),
    ),
  ];

  return (
    <div className="border-b border-line bg-elevated">
      <p lang={locale} className="wrap py-2.5 text-[0.8125rem] text-ink-soft">
        {t.skippedNote(names.join(", "))}
      </p>
    </div>
  );
}
