import { strings, type Locale } from "@/lib/i18n";
import { SOURCE_BY_ID } from "@/lib/sources";
import type { Coverage, Story } from "@/lib/types";

const linkClass =
  "inline-flex min-h-6 items-center gap-1.5 text-ink-soft underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink hover:decoration-ink";

/**
 * The other reports of the same event, each linking to its article:
 * "English version · Also covered by ● Setopati ● Khabarhub NE".
 * The same newsroom's translation comes first; other newsrooms follow,
 * same language before the other one. Renders nothing for single reports.
 * Sits above the card's stretched headline link.
 */
export function CoverageList({ story, locale, className = "" }: { story: Story; locale: Locale; className?: string }) {
  if (!story.also?.length) return null;
  const t = strings[locale];
  const translations = story.also.filter((c) => c.source === story.source);
  // Stable sort: newest first within each language.
  const others = story.also
    .filter((c) => c.source !== story.source)
    .sort((a, b) => Number(a.lang !== story.lang) - Number(b.lang !== story.lang));

  return (
    <div className={`relative z-10 flex flex-wrap items-center gap-x-3 text-[0.8125rem] ${className}`}>
      {translations.map((c) => (
        <a key={c.id} href={c.url} target="_blank" rel="noopener noreferrer" title={c.title} lang={locale} className={linkClass}>
          {c.lang === "en" ? t.englishVersion : t.nepaliVersion}
        </a>
      ))}
      {others.length > 0 && (
        <span lang={locale} className="text-muted">
          {t.alsoCovered}
        </span>
      )}
      {others.map((c) => (
        <SourceLink key={c.id} report={c} storyLang={story.lang} />
      ))}
    </div>
  );
}

function SourceLink({ report, storyLang }: { report: Coverage; storyLang: Story["lang"] }) {
  const source = SOURCE_BY_ID[report.source];
  return (
    <a href={report.url} target="_blank" rel="noopener noreferrer" title={report.title} className={linkClass}>
      <span className="size-1.5 shrink-0 rounded-full" style={{ background: source.color }} aria-hidden />
      {source.short}
      {report.lang !== storyLang && (
        <span className="text-[0.6875rem] font-semibold text-muted">
          {report.lang === "en" ? "EN" : "NE"}
          <span className="sr-only">{report.lang === "en" ? " (English)" : " (Nepali)"}</span>
        </span>
      )}
    </a>
  );
}
