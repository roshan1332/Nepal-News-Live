import type { CSSProperties } from "react";
import { formatClock } from "@/lib/format";
import { strings, type Locale } from "@/lib/i18n";
import { SOURCE_BY_ID } from "@/lib/sources";
import type { Story } from "@/lib/types";

/**
 * Red "Breaking" crawl of lead stories from the last two hours. When nothing
 * qualifies it falls back to a quiet crawl of the latest headlines. Pure CSS
 * animation; pauses on hover or focus; static with reduced motion.
 */
export function BreakingBanner({ breaking, latest, locale }: { breaking: Story[]; latest: Story[]; locale: Locale }) {
  const t = strings[locale];
  const isBreaking = breaking.length > 0;
  const items = isBreaking ? breaking : latest.slice(0, 10);
  if (items.length === 0) return null;

  // Roughly constant reading speed regardless of how much text there is.
  const characters = items.reduce((n, s) => n + s.title.length + SOURCE_BY_ID[s.source].short.length + 14, 0);
  const style = { "--ticker-duration": `${Math.max(30, Math.round(characters * 0.14))}s` } as CSSProperties;

  return (
    <div
      className={`ticker relative flex h-10 items-stretch border-b text-[0.875rem] ${
        isBreaking ? "border-transparent bg-breaking text-breaking-ink" : "border-line bg-surface text-ink-soft"
      }`}
    >
      <p
        lang={locale}
        className={`flex shrink-0 items-center gap-2 px-3 text-[0.8125rem] font-semibold sm:px-5 ${
          isBreaking ? "bg-black/20" : "border-r border-line text-ink"
        }`}
      >
        {isBreaking && <span className="live-dot" aria-hidden />}
        {isBreaking ? t.breaking : t.latest}
      </p>
      <div className="ticker-viewport relative min-w-0 flex-1 overflow-hidden" role="region" aria-label={isBreaking ? t.breaking : t.latest}>
        <div className="ticker-track flex h-full w-max" style={style}>
          <TickerList items={items} locale={locale} strong={isBreaking} />
          <TickerList items={items} locale={locale} strong={isBreaking} clone />
        </div>
      </div>
    </div>
  );
}

function TickerList({ items, locale, strong, clone = false }: { items: Story[]; locale: Locale; strong: boolean; clone?: boolean }) {
  return (
    <ul className={clone ? "ticker-clone flex h-full" : "flex h-full"} aria-hidden={clone || undefined}>
      {items.map((s) => (
        <li key={s.id} className="flex h-full items-center">
          <a
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={clone ? -1 : undefined}
            className="group flex h-full items-center gap-3 pr-2 pl-6 whitespace-nowrap"
          >
            {s.publishedAt && !s.dateOnly && (
              <span className={`tabular-nums ${strong ? "" : "text-muted"}`}>{formatClock(s.publishedAt, locale)}</span>
            )}
            <span lang={s.lang} className={`font-medium group-hover:underline ${strong ? "" : "text-ink"}`}>
              {s.title}
            </span>
            {/* Full-strength text on red: dimming it fails contrast (4.5:1). */}
            <span className={strong ? "" : "text-muted"}>{SOURCE_BY_ID[s.source].short}</span>
          </a>
          <span className={`ml-4 h-3.5 w-px ${strong ? "bg-current opacity-40" : "bg-line-strong"}`} aria-hidden />
        </li>
      ))}
    </ul>
  );
}
