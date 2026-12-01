import type { Metadata, Viewport } from "next";
import { Mukta, Newsreader, Noto_Serif_Devanagari, Schibsted_Grotesk } from "next/font/google";
import { BackToTop } from "@/components/back-to-top";
import { InstallPrompt } from "@/components/install-prompt";
import { MarketBar } from "@/components/market-bar";
import { SeasonHead } from "@/components/season-head";
import { ServiceWorker } from "@/components/service-worker";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SITE_URL } from "@/lib/seo";
import { site, themeColors } from "@/lib/site";
import "./globals.css";

// Each style pairs a Latin face with a Devanagari one. The Latin fonts carry
// no Devanagari glyphs, so the browser switches per character and mixed
// Nepali/English text renders in the right face automatically.
//
// Headlines: Newsreader (Latin) + Noto Serif Devanagari
// Text & UI: Schibsted Grotesk (Latin) + Mukta (Devanagari)
//
// Newsreader uses the weight axis only: the optical-size axis roughly doubled the file.
const serif = Newsreader({
  subsets: ["latin"],
  variable: "--ff-serif",
  display: "swap",
});

const serifDeva = Noto_Serif_Devanagari({
  subsets: ["devanagari"],
  variable: "--ff-serif-deva",
  display: "swap",
});

const sans = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--ff-sans",
  display: "swap",
});

// Only regular weight: Nepali headlines use the serif, so a bold Mukta would
// be 65KB that's never shown.
const sansDeva = Mukta({
  subsets: ["devanagari"],
  weight: ["400"],
  variable: "--ff-sans-deva",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${site.name}: Nepal's headlines in one place`, template: `%s · ${site.name}` },
  description: site.description,
  applicationName: site.name,
  category: "news",
  appleWebApp: { capable: true, title: "Nepal News", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  openGraph: { siteName: site.name, type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: themeColors.dark,
  colorScheme: "dark light",
};

// Runs before first paint: applies a saved light-mode choice (dark is the
// default), marks that JS is available so scroll reveals can hide content, and
// catches the browser's install offer, which can fire before React loads.
const bootScript = `(function(){var d=document.documentElement;d.classList.add('js');try{if(localStorage.getItem('theme')==='light'){d.classList.remove('dark');d.style.colorScheme='light'}}catch(e){}window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__installEvent=e;window.dispatchEvent(new Event('nnl:installable'))})})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`dark ${serif.variable} ${serifDeva.variable} ${sans.variable} ${sansDeva.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        <SeasonHead />
      </head>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only z-[70] rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <MarketBar />
        <SiteHeader />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
        <BackToTop />
        <InstallPrompt />
        <ServiceWorker />
      </body>
    </html>
  );
}
