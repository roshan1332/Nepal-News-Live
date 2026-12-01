import { groupStories } from "@/lib/cluster";
import { getNews } from "@/lib/feeds";
import { pickBreaking, pickFront } from "@/lib/front";
import { localeFor, strings, type Edition } from "@/lib/i18n";
import { structuredData } from "@/lib/seo";
import { site } from "@/lib/site";
import { computeTrending } from "@/lib/trending";
import { BreakingBanner } from "./breaking-banner";
import { FeedNotice } from "./feed-notice";
import { LatestColumn } from "./latest-column";
import { NewsExplorer } from "./news-explorer";
import { StoryCard } from "./story-card";
import { TopStory } from "./top-story";
import { Trending } from "./trending";

/**
 * The front page for one edition: "all", Nepali ("ne") or English ("en").
 *
 *   Breaking banner
 *   Top story (big photo) + 3 secondary   |  Latest column
 *   Trending (+ globe on wide screens)
 *   Every story: search, sources, desks, grid
 */
export async function FrontPage({ edition }: { edition: Edition }) {
  const news = await getNews();
  const locale = localeFor(edition);
  const t = strings[locale];

  const reports = edition === "all" ? news.stories : news.stories.filter((s) => s.lang === edition);
  // One card per event, listing every newsroom that covered it.
  const stories = groupStories(reports);
  // "Now" is the last successful fetch, so the cached page is consistent with its data.
  const now = news.updatedAt ?? 0;

  const { lead, secondary } = pickFront(stories, now);
  const onFront = new Set([lead?.id, ...secondary.map((s) => s.id)]);
  const latest = stories.filter((s) => !onFront.has(s.id)).slice(0, 10);
  const breaking = pickBreaking(stories, now);
  // Counted over individual reports: more newsrooms on a topic is the signal.
  const trending = computeTrending(reports, now);
  const failed = edition === "all" ? news.failed : news.failed.filter((f) => f.key.endsWith(`-${edition}`));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(edition)).replace(/</g, "\\u003c") }}
      />
      <h1 lang={locale} className="sr-only">
        {site.name}: {t.frontTitle}
      </h1>

      <BreakingBanner breaking={breaking} latest={stories} locale={locale} />
      <FeedNotice failed={failed} locale={locale} />

      {/* season-hero: a faint seasonal glow behind the top of this section (globals.css). */}
      <section aria-label={t.topStory} className="season-hero wrap grid grid-cols-1 gap-x-12 gap-y-12 pt-5 pb-14 sm:pt-8 lg:grid-cols-12 lg:pt-10 lg:pb-16">
        <div className="min-w-0 lg:col-span-8">
          {lead ? (
            <TopStory story={lead} locale={locale} edition={edition} />
          ) : (
            <div className="py-16">
              <p lang={locale} className="font-serif text-4xl">{t.quiet}</p>
              <p lang={locale} className="mt-3 max-w-md text-muted">{t.quietHint}</p>
            </div>
          )}
          {secondary.length > 0 && (
            <div className="mt-10 grid gap-y-5 border-t border-line pt-8 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-8">
              {secondary.map((s) => (
                <StoryCard key={s.id} story={s} locale={locale} compact reveal={false} />
              ))}
            </div>
          )}
        </div>
        <div className="min-w-0 lg:col-span-4 lg:border-l lg:border-line lg:pl-10">
          <LatestColumn stories={latest} locale={locale} edition={edition} now={now} />
        </div>
      </section>

      {trending.length >= 2 && <Trending topics={trending} locale={locale} edition={edition} />}

      <NewsExplorer stories={stories} updatedAt={news.updatedAt} edition={edition} />
    </>
  );
}
