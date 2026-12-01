import { sourceCount } from "@/lib/cluster";
import { formatClock, formatDay } from "@/lib/format";
import { anchor, localDigits, strings, type Edition, type Locale } from "@/lib/i18n";
import { SOURCE_BY_ID } from "@/lib/sources";
import type { Story } from "@/lib/types";
import { FilterLink } from "./filter-link";
import { SectionHeading } from "./section-heading";

const DAY = 86_400_000;

/** The ten newest headlines, newest first, for quick scanning. */
export function LatestColumn({
  stories,
  locale,
  edition,
  now,
}: {
  stories: Story[];
  locale: Locale;
  edition: Edition;
  now: number;
}) {
  const t = strings[locale];
  const id = anchor("latest-title", edition);

  return (
    <aside aria-labelledby={id}>
      <SectionHeading id={id} title={t.latest} locale={locale} />
      <ol>
        {stories.map((s) => {
          const source = SOURCE_BY_ID[s.source];
          const others = sourceCount(s) - 1;
          const sameDay = s.publishedAt && !s.dateOnly && now - Date.parse(s.publishedAt) < DAY;
          return (
            <li key={s.id} className="border-b border-line">
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="group grid grid-cols-[3rem_minmax(0,1fr)] gap-3 py-3.5">
                <span className="pt-0.5 text-[0.8125rem] text-muted tabular-nums">
                  {s.publishedAt ? (sameDay ? formatClock(s.publishedAt, locale) : formatDay(s.publishedAt, locale)) : ""}
                </span>
                <span className="min-w-0">
                  <span
                    lang={s.lang}
                    className={`block font-serif text-ink ${s.lang === "ne" ? "text-[1rem] leading-[1.55]" : "text-[1.02rem] leading-snug"}`}
                  >
                    <span className="u-line">{s.title}</span>
                  </span>
                  <span className="kicker mt-1 flex items-center gap-1.5 text-muted">
                    <span className="size-1.5 shrink-0 rounded-full" style={{ background: source.color }} aria-hidden />
                    {source.short}
                    {others > 0 && (
                      <>
                        <span aria-hidden>+{localDigits(others, locale)}</span>
                        <span lang={locale} className="sr-only">
                          {t.andMore(others)}
                        </span>
                      </>
                    )}
                  </span>
                </span>
              </a>
            </li>
          );
        })}
      </ol>
      <FilterLink filter={{}} lang={locale} className="mt-4 inline-block text-[0.875rem] text-ink-soft underline decoration-line-strong underline-offset-4 hover:text-ink">
        {t.allStories}
      </FilterLink>
    </aside>
  );
}
