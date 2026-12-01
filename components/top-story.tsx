import { anchor, strings, type Edition, type Locale } from "@/lib/i18n";
import { SOURCE_BY_ID } from "@/lib/sources";
import type { Story } from "@/lib/types";
import { ArticleImage } from "./article-image";
import { BookmarkButton } from "./bookmark-button";
import { CoverageList } from "./coverage-list";
import { FilterLink } from "./filter-link";
import { ArrowRight, ArrowUpRight } from "./icons";
import { TimeAgo } from "./time-ago";

/** The front page's lead: a big photo, a big headline. */
export function TopStory({ story, locale, edition }: { story: Story; locale: Locale; edition: Edition }) {
  const t = strings[locale];
  const source = SOURCE_BY_ID[story.source];
  const ne = story.lang === "ne";
  // "अनलाइनखबरमा पढ्नुहोस्", not "Onlinekhabarमा पढ्नुहोस्".
  const sourceLabel = locale === "ne" ? source.nameNe : source.short;

  return (
    <article className="group relative">
      <a href={story.url} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden className="block">
        <div className="relative -mx-4 aspect-[16/10] overflow-hidden bg-surface sm:mx-0 sm:aspect-[16/9]">
          {/* The largest thing on screen: loaded eagerly at high priority. */}
          <ArticleImage
            src={story.image}
            label={source.short}
            priority
            sizes="(min-width: 1440px) 900px, (min-width: 1024px) 62vw, 100vw"
            className="object-cover transition duration-700 ease-out group-hover:scale-[1.02]"
          />
        </div>
      </a>

      <div className="mt-5 flex items-center gap-3">
        <p className="kicker flex min-w-0 flex-1 items-center gap-2 text-muted">
          <span className="size-1.5 shrink-0 rounded-full" style={{ background: source.color }} aria-hidden />
          <span className="truncate">{source.name}</span>
          {story.publishedAt && (
            <>
              <span aria-hidden>·</span>
              <TimeAgo iso={story.publishedAt} dateOnly={story.dateOnly} className="shrink-0" />
            </>
          )}
        </p>
        <BookmarkButton story={story} className="-my-2" />
      </div>

      <h2
        id={anchor("top-story", edition)}
        lang={story.lang}
        className={`mt-3 font-serif font-medium text-ink ${
          ne
            ? "text-[clamp(1.75rem,1.15rem+2.4vw,3.15rem)] leading-[1.32]"
            : "text-[clamp(2rem,1.2rem+2.9vw,3.85rem)] leading-[1.02] tracking-[-0.027em]"
        }`}
      >
        <a href={story.url} target="_blank" rel="noopener noreferrer" className="focus-visible:outline-offset-4">
          <span className="u-line">{story.title}</span>
          <span className="sr-only"> {t.opensSource(source.name)}</span>
        </a>
      </h2>

      {story.snippet && (
        <p
          lang={story.lang}
          className={`mt-4 max-w-[46rem] text-ink-soft ${
            ne ? "text-[1.06rem] leading-[1.75] sm:text-[1.15rem]" : "font-serif text-[1.15rem] leading-[1.5] sm:text-[1.28rem]"
          }`}
        >
          {story.snippet}
        </p>
      )}

      <CoverageList story={story} locale={locale} className="mt-4" />

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <a
          href={story.url}
          target="_blank"
          rel="noopener noreferrer"
          lang={locale}
          className="group/btn inline-flex items-center gap-2.5 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-bg transition-opacity hover:opacity-85"
        >
          {t.readOn(sourceLabel)}
          <ArrowUpRight className="size-4 transition-transform duration-300 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
        </a>
        <FilterLink
          filter={{ source: source.id }}
          lang={locale}
          className="group/more inline-flex items-center gap-2 rounded-full border border-line-strong px-5 py-3 text-sm font-medium text-ink-soft transition-colors hover:border-ink hover:text-ink"
        >
          {t.moreFrom(sourceLabel)}
          <ArrowRight className="size-3.5 transition-transform duration-300 group-hover/more:translate-x-0.5" />
        </FilterLink>
      </div>
    </article>
  );
}
