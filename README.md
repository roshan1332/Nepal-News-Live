# Nepal News Live

A fast, mobile-first aggregator for Nepal's news, in Nepali and English. It pulls the public RSS feeds of five newsrooms into one installable web app. Every story links to the original article.

| Newsroom | Feeds |
| --- | --- |
| Onlinekhabar | `onlinekhabar.com/feed` (Nepali), `english.onlinekhabar.com/feed` |
| Setopati | `setopati.com/feed` (Nepali) |
| Ratopati | `ratopati.com/feed` (Nepali), `english.ratopati.com/feed` |
| The Kathmandu Post | `kathmandupost.com/rss` |
| Nepali Times | `nepalitimes.com/feed` |

Built with Next.js 16 (App Router, Cache Components), Tailwind CSS 4, React Three Fiber (the globe) and GSAP (scroll reveals). No API keys are needed.

## Getting started

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

For production: `npm run build && npm start`. Set `NEXT_PUBLIC_SITE_URL` to your real address (see `.env.example`) so canonical links, the sitemap and share previews use it.

## Deploying

- **Docker (Render, Railway, Fly.io, any server):** the included `Dockerfile` builds Next.js's standalone server on Node 26 and runs it as a non-root user on `$PORT`. On Render, pick the Docker runtime and add `NEXT_PUBLIC_SITE_URL` (for example `https://your-app.onrender.com`) under Environment. Render passes it into the build. The build needs internet access, because it downloads fonts and prerenders the front pages from the RSS feeds.
- **Node without Docker:** build command `npm ci && npm run build`, start command `npm start`.
- **Vercel:** import the repository; only `NEXT_PUBLIC_SITE_URL` needs setting.

Photos are resized to WebP on all of these, since they run Linux.

## Pages

| Path | What it is |
| --- | --- |
| `/` | Every story, English labels |
| `/ne` | नेपाली संस्करण: Nepali stories, Nepali labels, Nepali digits and times ("१२ मिनेट अघि") |
| `/en` | English edition |
| `/saved` | Bookmarked stories, stored on the device and readable offline |
| `/offline` | Shown by the service worker when there's no connection |

Each edition is its own static page, so switching language is a normal link. Search engines see three properly labelled pages (hreflang).

## The front page

1. **Breaking banner:** a red crawl of stories the publishers themselves tagged as lead stories (मुख्य समाचार, मेन स्टोरी, Cover) in the last two hours. When there are none, it becomes a quiet "Latest" crawl.
2. **Top story:** the newest lead story with a photo, shown big, with three more from other newsrooms beneath it.
3. **Latest:** a column of the ten newest headlines with times.
4. **Trending:** the topics covered by the most stories in the last 24 hours. RSS carries no view counts, so this is about coverage, not readership. Topics come from publisher tags (रास्वपा, Sandeep Lamichhane…) and names in English headlines, each matched against every story, and must be covered by two newsrooms (or by four stories from one). Tapping a topic searches for it. The globe sits beside this section on wide screens only; phones never download it.
5. **Every story:** search (Nepali or English), source chips, sticky category tabs with live counts, and the card grid (12 at a time).

**Reader features:** dark/light mode, bookmarks (the icon on every card; the header shows the count), a back-to-top button, and search reachable from the header.

## Installable app (PWA)

- **Manifest:** `app/manifest.ts`, with icons in `public/icons/`, including a maskable icon for Android.
- **Service worker:** `public/sw.js`. It serves fresh pages when online, falls back to the last copy and then `/offline`, caches hashed assets, and keeps up to 150 resized photos.
- **Install prompt:** after a reader shows interest (scrolls a screen or stays 25 seconds), a small card offers "Add to home screen". Android and desktop Chrome get the browser's install dialog; iPhone Safari, which has none, gets instructions. "Not now" hides it for two weeks.

The service worker only registers in production builds, and installing needs HTTPS (localhost is exempt).

## SEO

- Per-edition `<title>` and description, in Nepali for `/ne`.
- Canonical and hreflang links, plus Open Graph and Twitter cards with a share image (`app/opengraph-image.png`).
- `robots.txt` and `sitemap.xml` (with language alternates).
- schema.org `WebSite` and `Organization` data.
- `/saved` and `/offline` are `noindex`.

## How fetching works

`lib/feeds.ts` fetches each of the seven feeds in a `'use cache'` function:

- **Every 10 minutes.** A feed is cached for 10 minutes; after that, the next visit refreshes it in the background while visitors keep getting the cached page instantly.
- **Failures are skipped.** A feed that errors, times out, or isn't RSS is left out. The rest of the page renders, a slim notice names the missing newsroom, and that feed is retried about a minute later. An earlier copy is shown if one exists.
- **Kathmandu Post enrichment.** Its feed has no dates or images, so each new article page is fetched once (six at a time) for its `og:image` and "Published/Updated at" time, then cached for days.
- **Normalising.** `lib/rss.ts` parses RSS and Atom, cleans HTML, strips datelines ("१५ मंसिर, काठमाडौं ।"), trims snippets at word boundaries, files each story under a desk using publisher tags and URL sections, and keeps topic tags for Trending.

To add or remove a newsroom, edit `lib/sources.ts`, including `IMAGE_HOSTS` if its photos come from a new host.

## Nepali and English text

| Use | Latin | Devanagari |
| --- | --- | --- |
| Headlines | Newsreader | Noto Serif Devanagari |
| Text and UI | Schibsted Grotesk | Mukta |

Every story carries `lang="ne"` or `lang="en"`. Nepali text never gets letter-spacing, which would break the shirorekha, and gets taller line-heights. Search ignores case and zero-width joiners. Interface text lives in `lib/i18n.ts`.

## Performance

Lighthouse's mobile test (simulated slow 4G and a 4× slower CPU), with photos excluded (see below):

| Page | Performance | Largest paint | Blocking time | Layout shift |
| --- | --- | --- | --- | --- |
| `/` | 94 | 1.1 s | 300 ms | 0 |
| `/ne` | 92 | 0.9 s | 340 ms | 0 |
| `/en` | 99 | 0.9 s | 120 ms | 0 |

Accessibility, best practices and SEO scored 100 on all three. Blocking time varies by a couple of hundred milliseconds between runs.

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
  manifest.ts, robots.ts, sitemap.ts, opengraph-image.png, icon.png, apple-icon.png
lib/
  sources.ts              newsrooms, feed URLs, image hosts
  feeds.ts                fetching, caching, failure handling, KP enrichment
  rss.ts                  parsing, cleanup, snippets, categories, topic tags
  front.ts, trending.ts   top story, breaking, trending selection
  i18n.ts, format.ts      editions, Nepali/English strings, digits and dates
  bookmarks.ts            saved stories (localStorage)
  filters.ts              URL-backed filter state
components/
  front-page.tsx          page assembly
  breaking-banner, top-story, latest-column, trending, news-explorer, story-card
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
| `npm run globe:points` | Rebuild the globe's land dots |

Headlines and summaries belong to their publishers and are shown with links back to the source.
