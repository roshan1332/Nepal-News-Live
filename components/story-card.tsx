import { strings, type Locale } from "@/lib/i18n";
import { SOURCE_BY_ID } from "@/lib/sources";
import type { Story } from "@/lib/types";
import { ArticleImage } from "./article-image";
import { BookmarkButton } from "./bookmark-button";
import { CoverageList } from "./coverage-list";
import { TimeAgo } from "./time-ago";

/**
 * A story from any newsroom, linking straight to the publisher.
 * Phones: a compact row with the thumbnail on the right.
 * Wider screens: a vertical card with a 16:10 image on top.
 * `compact` drops the snippet; `reveal={false}` skips the scroll animation
 * (for cards already on screen at load, so they paint immediately).
 * Stories covered by several newsrooms list the others below.
 */
export function StoryCard({
  story,
  locale,
  compact = false,
  reveal = true,
}: {
  story: Story;
  locale: Locale;
  compact?: boolean;
  reveal?: boolean;
}) {
  const source = SOURCE_BY_ID[story.source];
  const ne = story.lang === "ne";

  return (
    <article
      data-reveal={reveal ? "" : undefined}
      className="group relative grid grid-cols-[minmax(0,1fr)_6.5rem] gap-x-4 border-b border-line pb-5 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-4 has-[a:focus-visible]:outline-accent sm:flex sm:flex-col sm:border-b-0 sm:pb-0"
    >
      <div className="relative order-2 aspect-square self-start overflow-hidden rounded-[3px] bg-surface sm:order-1 sm:aspect-[16/10] sm:w-full sm:self-stretch sm:rounded-none">
        <ArticleImage
          src={story.image}
          label={source.short}
          sizes="(min-width: 1536px) 340px, (min-width: 1024px) 30vw, (min-width: 640px) 46vw, 104px"
          className="object-cover transition duration-500 ease-out group-hover:scale-[1.03]"
        />
      </div>

      <div className="order-1 min-w-0 sm:order-2 sm:pt-3">
        <div className="flex items-center gap-2">
          <p className="kicker flex min-w-0 flex-1 items-center gap-2 text-muted">
            <span className="size-1.5 shrink-0 rounded-full" style={{ background: source.color }} aria-hidden />
            <span className="truncate">{source.short}</span>
            {story.publishedAt && (
              <>
                <span aria-hidden>·</span>
                <TimeAgo iso={story.publishedAt} dateOnly={story.dateOnly} className="shrink-0" />
              </>
            )}
          </p>
          <BookmarkButton story={story} className="-my-2 -mr-2" />
        </div>

        <h3
          lang={story.lang}
          className={`mt-1.5 font-serif font-medium text-ink sm:mt-2 ${
            ne
              ? "text-[1.06rem] leading-[1.5] sm:text-[1.17rem]"
              : "text-[1.08rem] leading-[1.25] tracking-[-0.01em] sm:text-[1.24rem]"
          }`}
        >
          <a href={story.url} target="_blank" rel="noopener noreferrer" className="after:absolute after:inset-0 focus-visible:outline-none">
            <span className="u-line">{story.title}</span>
            <span className="sr-only"> {strings[locale].opensSource(source.name)}</span>
          </a>
        </h3>

        {!compact && story.snippet && (
          <p
            lang={story.lang}
            className={`mt-2 line-clamp-2 text-muted sm:line-clamp-3 ${
              ne ? "text-[0.94rem] leading-[1.65]" : "text-[0.92rem] leading-relaxed"
            }`}
          >
            {story.snippet}
          </p>
        )}
      </div>

      {/* Full card width on phones, where the text column is narrow. */}
      <CoverageList story={story} locale={locale} className="order-3 col-span-2 mt-2.5 sm:mt-3" />
    </article>
  );
}
