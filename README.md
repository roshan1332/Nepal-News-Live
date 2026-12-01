# Nepal News Live

A fast, mobile-first aggregator for Nepal's news, in Nepali and English. It pulls the public RSS feeds of nine newsrooms into one installable web app, with one card per story listing every newsroom that covered it. Every story links to the original article.

| Newsroom | Feeds |
| --- | --- |
| Onlinekhabar | `onlinekhabar.com/feed` (Nepali), `english.onlinekhabar.com/feed` |
| Setopati | `setopati.com/feed` (Nepali) |
| Ratopati | `ratopati.com/feed` (Nepali), `english.ratopati.com/feed` |
| Khabarhub | `khabarhub.com/feed` (Nepali), `english.khabarhub.com/feed` |
| Himal Khabar | `himalkhabar.com/feed` (Nepali) |
| BBC News Nepali | `feeds.bbci.co.uk/nepali/rss.xml` (Nepali) |
| The Kathmandu Post | `kathmandupost.com/rss` |
| The Himalayan Times | `thehimalayantimes.com/rssFeed/15` (its Nepal section) |
| Nepali Times | `nepalitimes.com/feed` |

Tried and left out: Annapurna Post and Annapurna Express (no dates in the feed); Baahrakhari, Nepal Live, Nepal News and Deshsanchar (almost no photos); Republica, Nagarik, Ekantipur, Gorkhapatra, The Rising Nepal, Lokaantar and Nepal Press (no working feed); Ukaalo and Pahilo Post (blocked or down).

Built with Next.js 16 (App Router, Cache Components), Tailwind CSS 4, React Three Fiber (the globe) and GSAP (scroll reveals). No API keys are needed.

## Getting started

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

For production: `npm run build && npm start`.

Canonical links, share images and the sitemap use `https://nepal-news-live.onrender.com` (`site.url` in `lib/site.ts`), even in a local build. To serve from another domain, change `site.url` or set `NEXT_PUBLIC_SITE_URL` at build time (see `.env.example`).

## Deploying

- **Docker (Render, Railway, Fly.io, any server):** the included `Dockerfile` builds Next.js's standalone server on Node 26 and runs it as a non-root user on `$PORT`. On Render, pick the Docker runtime; no environment variables are required. The build needs internet access, because it downloads fonts and prerenders the pages from the RSS feeds.
- **Node without Docker:** build command `npm ci && npm run build`, start command `npm start`.
- **Vercel:** import the repository. Set `NEXT_PUBLIC_SITE_URL` if it won't be served from the Render address.

Photos are resized to WebP on all of these, since they run Linux.

## Pages

| Path | What it is |
| --- | --- |
| `/` | Every story, English labels |
| `/ne` | नेपाली संस्करण: Nepali stories, Nepali labels, Nepali digits and times ("१२ मिनेट अघि") |
| `/en` | English edition |
| `/saved` | Bookmarked stories, stored on the device and readable offline (the bookmark icon in the header) |
| `/about`, `/privacy`, `/contact` | How the site works and where its data comes from; what's stored and seen; GitHub Issues for contact |
| `/offline` | Shown by the service worker when there's no connection |

Each edition is its own static page, so switching language is a normal link. Search engines see three properly labelled pages (hreflang).

## The bar at the top

A slim strip above the header on every page, scrolling sideways on phones:

- **Today's date** in Bikram Sambat and AD ("Tuesday, 15 Mangsir 2083 · 1 Dec 2026"), and the time in Kathmandu. The conversion (`lib/bikram-sambat.ts`) uses the official month-length table for 2080–2090 BS, checked day by day against `nepali-date-converter`. It runs in the browser, so the date turns over at midnight NPT.
- **NEPSE index** (NepaliPaisa), **gold and silver per tola** (FENEGOSIDA), **USD and INR rates** (Nepal Rastra Bank) and **Kathmandu weather** (Open-Meteo, CC BY 4.0).

`lib/market.ts` fetches each source on the server in a `'use cache'` function (every 15 minutes for NEPSE and weather, 30 for the daily rates), keeps the last good value, and leaves an item out when its source is down. NRB closes connections that arrive back to back, so requests retry after a pause.

## Seasonal themes

`lib/seasons.ts` is the one config file: each theme's dates, accent colours (light and dark), decoration colours, header garland and animation. The site uses the first theme whose dates include today in Kathmandu.

| Theme | When | Garland | Animation |
| --- | --- | --- | --- |
| Christmas and winter | 1 Dec – 5 Jan | String of lights | Soft snow |
| Maghe Sankranti | Around 1 Magh (mid-January), calculated | Warm gold band | A light sweeping across |
| Holi | The week up to Fagu Purnima (yearly list) | Colour-powder dots | Powder bursts |
| Nepali New Year | Around 1 Baisakh (mid-April), calculated | Crimson and gold bunting | Sparkles |
| Monsoon | 1 Jun – 31 Aug | Blue-green waves | Light rain streaks |
| Dashain | Ghatasthapana to Kojagrat Purnima (yearly list) | Kite string | Kites |
| Tihar | Kag Tihar to Bhai Tika (yearly list) | Marigold garland | Diyas flickering (dark mode turns warm brown) |

- **Update once a year.** Holi, Dashain and Tihar follow the lunar calendar, so their dates are a per-year list in `lib/seasons.ts`. Add next year's dates each January–February, when Nepal's official calendar comes out. The 2027 dates there are provisional. If a list runs out, the server logs `[seasons] … has no upcoming dates`.
- **Preview** any theme with `?theme=<id>`: `/?theme=christmas`, `/?theme=tihar`, `/?theme=dashain`, `/?theme=holi`, `/?theme=new-year`, `/?theme=maghe-sankranti`, `/?theme=monsoon`. Use `?theme=none` for the plain site. Previews ignore the festive toggle and the breaking-news switch.
- **Header and hero only.** A garland along the header's bottom edge, one small animation behind the header's content, the accent colour, and a faint glow at the top of the front page's lead. Story cards, story text and the red Breaking banner never change.
- **Readers stay in control.** The sparkle button in the header turns decorations off (and back on). The choice is remembered on the device.
- **Serious news comes first.** While a major breaking story is on the front page, decorations switch off by themselves. That means grave news (deaths, a disaster) from the last six hours that at least four newsrooms are covering (`majorBreaking` in `lib/front.ts`).
- **Gentle motion.** Animations use only transform and opacity, run a few cycles (about 5–20 seconds) and stop. With "reduce motion" switched on, moving particles are hidden and kites and diyas hold still.
- **Contrast.** `npm run check:themes` checks every theme in light and dark mode against WCAG minimums: 3:1 for the accent on every background, 4.5:1 for text on the accent, for body text on Tihar's warmer dark paper, and for muted text over the hero glow.
- **No flash, still static.** A tiny script in `<head>` picks the theme before the first paint from the reader's own date, so cached pages switch on the right day and every page stays static.

## The front page

1. **Breaking banner:** a red crawl of stories the publishers themselves tagged as lead stories (मुख्य समाचार, मेन स्टोरी, Cover) in the last two hours. When there are none, it becomes a quiet "Latest" crawl.
2. **Top story:** the story with a photo that scores best on coverage: one point per newsroom that reported it, a point and a half if a publisher tagged it as its lead, minus a quarter point per hour of age. Three more from other newsrooms sit beneath it.
3. **Latest:** a column of the ten newest headlines with times ("Ratopati +2" when other newsrooms covered it too).
4. **Trending:** the topics covered by the most stories in the last 24 hours. RSS carries no view counts, so this is about coverage, not readership. Topics come from publisher tags (रास्वपा, Sandeep Lamichhane…) and names in English headlines, each matched against every story, and must be covered by two newsrooms (or by four stories from one). Tapping a topic searches for it. The globe sits beside this section on wide screens only; phones never download it.
5. **Every story:** search (Nepali or English), source chips, sticky category tabs with live counts, and the card grid (12 at a time). Search and the source filter match every report in a group.

### One card per story

`lib/cluster.ts` groups reports of the same event, so each story appears once with "Also covered by ● Setopati ● Khabarhub" links to every other report:

- **Translations:** Onlinekhabar, Ratopati and Khabarhub run English versions of their Nepali stories with the same photo, so an identical image file (same newsroom, other language) links them. The card shows one language version, the one most newsrooms used, and links the other as "English version" or "Nepali version".
- **Other newsrooms:** headlines and summaries are compared with TF-IDF cosine similarity, within a language and a 36-hour window. Nepali words are normalised first (spelling variants such as काठमाडौँ/काठमाडौं, attached postpositions such as -को, -मा, -लाई, Devanagari digits). Pairs scoring 0.36 or more join; on real feeds, pairs above 0.4 were consistently the same event.
- **Safeguards:** a group never holds two reports from the same newsroom in the same language (a follow-up isn't a duplicate), and every same-language pair in it must resemble each other, so unrelated stories can't chain together.

Trending counts individual reports, since several newsrooms covering a topic is the signal.

**Reader features:** dark/light mode, bookmarks (the icon on every card; the header shows the count), a back-to-top button, and search reachable from the header.

## Installable app (PWA)

- **Manifest:** `app/manifest.ts`, with icons in `public/icons/`, including a maskable icon for Android.
- **Service worker:** `public/sw.js`. It serves fresh pages when online, caches hashed assets, and keeps up to 150 resized photos.
  - **Slow server:** if the server takes more than 5 seconds (Render's free tier can take 30+ to wake up), it shows the saved copy and still saves the fresh page when it arrives. The page then offers "Newer headlines are ready · Refresh".
  - **Unsaved pages:** a page with no saved copy waits for the server; `/offline` appears only when there's no connection.
  - **Saved pages keep working after a deploy:** saving a page also saves the scripts, styles and fonts it uses, because the server only keeps the current build's files. Version 1 didn't, so after a deploy a phone could show a saved page that never started up (no relative times, no buttons). The bump to `v2` clears those old copies.
- **Install prompt:** after a reader shows interest (scrolls a screen or stays 25 seconds), a small card offers "Add to home screen". Android and desktop Chrome get the browser's install dialog; iPhone Safari, which has none, gets instructions. "Not now" hides it for two weeks.

The service worker only registers in production builds, and installing needs HTTPS (localhost is exempt).

## SEO

- Per-edition `<title>` and description, in Nepali for `/ne`.
- Canonical and hreflang links, plus Open Graph and Twitter cards with a share image (`app/opengraph-image.png`).
- `robots.txt` and `sitemap.xml` (with language alternates).
- schema.org `WebSite` and `Organization` data.
- `/saved` and `/offline` are `noindex`.

## How fetching works

`lib/feeds.ts` fetches each of the twelve feeds (up to 25 stories each) in a `'use cache'` function:

- **Every 10 minutes.** A feed is cached for 10 minutes; after that, the next visit refreshes it in the background while visitors keep getting the cached page instantly.
- **Failures are skipped.** A feed that errors, times out, or isn't RSS is left out. The rest of the page renders, a slim notice names the missing newsroom, and that feed is retried about a minute later. An earlier copy is shown if one exists.
- **Kathmandu Post enrichment.** Its feed has no dates or images, so each new article page is fetched once (six at a time) for its `og:image` and "Published/Updated at" time, then cached for days.
- **Normalising.** `lib/rss.ts` parses RSS and Atom, cleans HTML, strips datelines ("१५ मंसिर, काठमाडौं ।", "काठमाडौँ– ", "KATHMANDU:"), turns The Himalayan Times' "Key Takeaways" bullets into sentences, trims snippets at word boundaries, and keeps topic tags for Trending.
- **Sections.** A story's desk comes from the publisher's own sections where they name one (categories, or the URL path for the Kathmandu Post, The Himalayan Times and Setopati). Otherwise specific headline words decide: "क्रिकेट", "Gold Cup" for Sports; "NEPSE", "ब्याजदर" for Business; "फिल्म", "actress" for Entertainment. Faraway places and leaders mark World, but only in Nepali headlines that don't mention Nepal (English feeds without sections are home-news feeds, where "US climber found dead at Mera Peak" is a Nepal story). Anything else is National.

To add or remove a newsroom, edit `lib/sources.ts`, including `IMAGE_HOSTS` if its photos come from a new host.

## Nepali and English text

| Use | Latin | Devanagari |
| --- | --- | --- |
| Headlines | Newsreader | Noto Serif Devanagari |
| Text and UI | Schibsted Grotesk | Mukta |

Every story carries `lang="ne"` or `lang="en"`. Nepali text never gets letter-spacing, which would break the shirorekha, and gets taller line-heights. Search ignores case, zero-width joiners and common spelling variants (ँ/ं, ी/ि, ू/ु). Interface text lives in `lib/i18n.ts`.

## Performance

Lighthouse's mobile test (simulated slow 4G and a 4× slower CPU), with photos excluded (see below):

| Page | Performance | Largest paint | Blocking time | Layout shift |
| --- | --- | --- | --- | --- |
| `/` | 96 | 1.1 s | 240 ms | 0 |
| `/ne` | 93 | 1.1 s | 310 ms | 0 |
| `/en` | 98 | 1.1 s | 170 ms | 0 |
| `/about` | 100 | 0.8 s | 90 ms | 0 |

Accessibility, best practices and SEO scored 100 on all of them. Blocking time varies by a couple of hundred milliseconds between runs.

What keeps it fast:

- **Static pages,** served from cache (about 16 ms on the server).
- **The top photo** loads at high priority; every other image loads lazily.
- **Three.js and GSAP** load only when needed (the globe only on wide screens).
- **Self-hosted fonts.** Devanagari faces download only when Nepali text is on screen.

**Photos on Windows with Smart App Control.** Next.js resizes photos with `sharp`, a native library. Smart App Control blocks its unsigned DLL, so on such a PC (including the one this was built on) photos are served at full size. Some are 1–6 MB, which makes local tests look much slower than production. On Vercel or any Linux or macOS server, photos are resized to WebP (typically 10–80 KB each). The table above excludes photos for that reason. A production run with photos hasn't been measured yet.

## Project map

```
app/
  page.tsx, ne/, en/      the three editions (all render components/front-page.tsx)
  saved/, offline/        bookmarks and the offline fallback
  about/, privacy/, contact/
  manifest.ts, robots.ts, sitemap.ts, opengraph-image.png, icon.png, apple-icon.png
lib/
  site.ts                 name, production URL, repository, home city
  sources.ts              newsrooms, feed URLs, image hosts
  feeds.ts                fetching, caching, failure handling, KP enrichment
  rss.ts                  parsing, cleanup, snippets, sections, topic tags
  cluster.ts              grouping reports of the same event
  seasons.ts              seasonal themes: dates, colours, decorations (update lunar dates yearly)
  season-calendar.ts      turns those rules into date ranges
  market.ts               NEPSE, gold, exchange rates, weather
  bikram-sambat.ts        BS dates
  front.ts, trending.ts   top story, breaking, trending selection
  i18n.ts, format.ts      editions, Nepali/English strings, digits and dates
  text.ts                 matching: normalising and stemming Nepali
  bookmarks.ts            saved stories (localStorage)
  filters.ts              URL-backed filter state
components/
  front-page.tsx          page assembly
  breaking-banner, top-story, latest-column, trending, news-explorer, story-card, coverage-list
  market-bar, market-strip  the bar at the top
  season-head, season-decor seasonal theme script/colours and header decorations
  header-controls.tsx     edition switch, search, saved, desk menu
  install-prompt, back-to-top, service-worker
public/sw.js              service worker
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run check:themes` | Contrast check for every seasonal theme |
| `npm run globe:points` | Rebuild the globe's land dots |

Headlines and summaries belong to their publishers and are shown with links back to the source.
