import Link from "next/link";
import { ProsePage } from "@/components/prose-page";
import { CATEGORIES } from "@/lib/categories";
import { nepaliDigits } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import { site } from "@/lib/site";
import { SOURCES } from "@/lib/sources";

export const metadata = pageMetadata(
  "/about",
  "About",
  `How ${site.name} gathers Nepal's headlines from ${SOURCES.length} newsrooms, groups reports of the same event, and where the market and weather figures come from.`,
);

const LANGUAGE = { ne: "Nepali", en: "English" } as const;

export default function AboutPage() {
  return (
    <ProsePage
      title="About"
      titleNe="हाम्रो बारेमा"
      summaryNe={`नेपाल न्युज लाइभले नेपालका ${nepaliDigits(SOURCES.length)} समाचार संस्थाका ताजा समाचार नेपाली र अंग्रेजीमा एकै पेजमा ल्याउँछ, हरेक १० मिनेटमा। एउटै घटनाबारे धेरै संस्थाले लेखेका समाचार एउटै कार्डमा देखिन्छन्, र हरेक समाचारले मूल लेखमा लैजान्छ।`}
    >
      <p>
        {site.name} puts the latest headlines from {SOURCES.length} Nepali newsrooms on one page, in Nepali and English, and
        refreshes them every 10 minutes. Every headline links to the full article on the publisher&apos;s own site. We
        don&apos;t copy or host articles.
      </p>

      <h2>How it works</h2>
      <ul>
        <li>
          Our server reads each newsroom&apos;s public RSS feed at most every 10 minutes and keeps the last good copy, so a
          site that&apos;s down for a while doesn&apos;t leave a gap.
        </li>
        <li>
          <strong>One card per story.</strong> When several newsrooms report the same event, their reports become one card
          that lists every newsroom that covered it, with a link to each. A newsroom&apos;s Nepali and English versions of a
          story count as one, and the card shows the language most newsrooms used. Matching is automatic, from shared words
          in headlines and summaries and from shared photos, so now and then it misses a pair.
        </li>
        <li>
          <strong>Sections</strong> ({CATEGORIES.map((c) => c.en).join(", ")}) come from the publisher&apos;s own section
          names where it gives them, and otherwise from words in the headline.
        </li>
        <li>
          <strong>The top story</strong> is the one the most newsrooms covered recently, with a boost for stories a
          publisher marked as its own lead. <strong>Trending</strong> lists the topics with the most stories across the
          most newsrooms in the last 24 hours. Neither depends on what readers click: we don&apos;t track that.
        </li>
      </ul>

      <h2>Sources</h2>
      <ul>
        {SOURCES.map((s) => (
          <li key={s.id}>
            <a href={s.home} target="_blank" rel="noopener noreferrer">
              {s.name}
            </a>{" "}
            <span lang="ne" className="text-muted">
              {s.nameNe}
            </span>{" "}
            <span className="text-muted">· {s.feeds.map((f) => LANGUAGE[f.lang]).join(" and ")}</span>
          </li>
        ))}
      </ul>
      <p>
        Headlines, summaries and photos belong to their publishers. {site.name} isn&apos;t affiliated with any of these
        newsrooms. If you run one of them and would like your stories shown differently or not at all,{" "}
        <Link href="/contact">get in touch</Link>.
      </p>

      <h2>The bar at the top</h2>
      <ul>
        <li>
          <strong>Date</strong> in Bikram Sambat and the Gregorian calendar, worked out in your browser for Kathmandu time.
        </li>
        <li>
          <strong>NEPSE index</strong> from{" "}
          <a href="https://www.nepalipaisa.com" target="_blank" rel="noopener noreferrer">
            NepaliPaisa
          </a>
          , refreshed every 15 minutes.
        </li>
        <li>
          <strong>Gold and silver</strong>: the day&apos;s per-tola rates from the Federation of Nepal Gold and Silver
          Dealers&apos; Association (
          <a href="https://www.fenegosida.org" target="_blank" rel="noopener noreferrer">
            FENEGOSIDA
          </a>
          ).
        </li>
        <li>
          <strong>Exchange rates</strong>: the buying rates published daily by{" "}
          <a href="https://www.nrb.org.np/forex/" target="_blank" rel="noopener noreferrer">
            Nepal Rastra Bank
          </a>
          , for one US dollar and 100 Indian rupees.
        </li>
        <li>
          <strong>Weather</strong> for Kathmandu from{" "}
          <a href="https://open-meteo.com" target="_blank" rel="noopener noreferrer">
            Open-Meteo
          </a>{" "}
          (
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">
            CC BY 4.0
          </a>
          ).
        </li>
      </ul>
      <p>These figures are for information only. Check with the source before you trade or buy.</p>

      <h2>Open source</h2>
      <p>
        The code behind this site is public on{" "}
        <a href={site.repo} target="_blank" rel="noopener noreferrer">
          GitHub
        </a>
        . See also <Link href="/privacy">Privacy</Link> and <Link href="/contact">Contact</Link>.
      </p>
    </ProsePage>
  );
}
