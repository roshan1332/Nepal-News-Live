import { anchor, localDigits, strings, type Edition, type Locale } from "@/lib/i18n";
import { SOURCE_BY_ID } from "@/lib/sources";
import type { TrendingTopic } from "@/lib/trending";
import { FilterLink } from "./filter-link";
import { GlobePanel } from "./globe/globe-panel";
import { SectionHeading } from "./section-heading";

const isDevanagari = (value: string) => /[ऀ-ॿ]/.test(value);

/** Most-covered topics of the last 24 hours, with the globe on wide screens. */
export function Trending({ topics, locale, edition }: { topics: TrendingTopic[]; locale: Locale; edition: Edition }) {
  const t = strings[locale];
  const ranked = topics.slice(0, 5);
  const id = anchor("trending-title", edition);

  return (
    <section aria-labelledby={id} className="border-y border-line bg-surface/50">
      {/* grid-cols-1 = minmax(0, 1fr): the column can't grow past the screen to fit the chip row. */}
      <div className="wrap grid grid-cols-1 gap-x-14 gap-y-10 py-12 lg:grid-cols-12 lg:py-14">
        <div className="min-w-0 lg:col-span-7">
          <SectionHeading id={id} title={t.trending} note={t.trendingNote} locale={locale} />

          {/* Every topic doubles as a search. */}
          <ul className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            {topics.map((topic) => (
              <li key={topic.label} className="shrink-0">
                <FilterLink
                  filter={{ q: topic.label }}
                  lang={isDevanagari(topic.label) ? "ne" : "en"}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-bg px-3.5 py-1.5 text-[0.875rem] text-ink-soft transition-colors hover:border-ink hover:text-ink"
                >
                  {topic.label}
                  <span className="text-[0.75rem] text-muted tabular-nums">{localDigits(topic.stories.length, locale)}</span>
                </FilterLink>
              </li>
            ))}
          </ul>

          <ol className="mt-6 grid grid-cols-1 gap-x-10 sm:grid-cols-2">
            {ranked.map((topic, i) => {
              const story = topic.stories[0];
              const source = SOURCE_BY_ID[story.source];
              return (
                <li key={topic.label} className="grid grid-cols-[2rem_minmax(0,1fr)] border-t border-line py-4">
                  <span className="font-serif text-[1.4rem] leading-none text-muted tabular-nums">{localDigits(i + 1, locale)}</span>
                  <div className="min-w-0">
                    <FilterLink
                      filter={{ q: topic.label }}
                      lang={isDevanagari(topic.label) ? "ne" : "en"}
                      className="kicker inline-flex flex-wrap items-baseline gap-x-2 font-medium text-ink hover:underline"
                    >
                      {topic.label}
                      <span lang={locale} className="font-normal text-muted">
                        {t.storiesAbout(topic.stories.length, topic.sources)}
                      </span>
                    </FilterLink>
                    <a href={story.url} target="_blank" rel="noopener noreferrer" className="group mt-1.5 block">
                      <span
                        lang={story.lang}
                        className={`block font-serif text-ink ${story.lang === "ne" ? "text-[1.02rem] leading-[1.55]" : "text-[1.05rem] leading-snug"}`}
                      >
                        <span className="u-line">{story.title}</span>
                      </span>
                      <span className="kicker mt-1 block text-muted">{source.short}</span>
                    </a>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Shown on wide screens only; phones never download it. */}
        <div className="hidden lg:col-span-5 lg:col-start-8 lg:block lg:self-center">
          <GlobePanel />
        </div>
      </div>
    </section>
  );
}
