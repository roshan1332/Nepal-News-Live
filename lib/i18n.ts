// Editions and interface text. "/" shows every story with English labels,
// "/ne" is the Nepali edition (Nepali stories, labels and digits), "/en" the
// English edition. Shared by server and client.

export type Locale = "en" | "ne";
export type Edition = "all" | "ne" | "en";

export const EDITIONS: { id: Edition; path: string; label: string; lang: Locale }[] = [
  { id: "all", path: "/", label: "All", lang: "en" },
  { id: "ne", path: "/ne", label: "नेपाली", lang: "ne" },
  { id: "en", path: "/en", label: "English", lang: "en" },
];

export const localeFor = (edition: Edition): Locale => (edition === "ne" ? "ne" : "en");

export function editionFromPath(pathname: string): Edition {
  if (pathname === "/ne" || pathname.startsWith("/ne/")) return "ne";
  if (pathname === "/en" || pathname.startsWith("/en/")) return "en";
  return "all";
}

export const editionPath = (edition: Edition) => EDITIONS.find((e) => e.id === edition)!.path;

/**
 * Element ids on a front page, unique per edition ("stories", "stories-ne").
 * Next.js keeps a previously visited page mounted (hidden) for instant
 * back/forward, so two editions can share the document; plain ids would collide.
 */
export const anchor = (name: string, edition: Edition) => (edition === "all" ? name : `${name}-${edition}`);

const DEVANAGARI_DIGITS = "०१२३४५६७८९";

/** "12:05" → "१२:०५" */
export const nepaliDigits = (value: string | number) =>
  String(value).replace(/\d/g, (d) => DEVANAGARI_DIGITS[Number(d)]);

export const localDigits = (value: string | number, locale: Locale) =>
  locale === "ne" ? nepaliDigits(value) : String(value);

const en = {
  topStory: "Top story",
  latest: "Latest",
  trending: "Trending",
  trendingNote: "Topics with the most stories in the last 24 hours",
  breaking: "Breaking",
  readOn: (source: string) => `Read on ${source}`,
  moreFrom: (source: string) => `More from ${source}`,
  alsoCovered: "Also covered by",
  englishVersion: "English version",
  nepaliVersion: "Nepali version",
  andMore: (n: number) => `and ${n} more ${n === 1 ? "newsroom" : "newsrooms"}`,
  allStories: "All stories",
  storiesTitle: "All stories",
  updated: (time: string) => `Updated ${time} NPT`,
  search: "Search stories",
  searchPlaceholder: "Search stories · समाचार खोज्नुहोस्",
  allSources: "All sources",
  sourceFilter: "Filter by source",
  desks: "News desks",
  storyCount: (n: number) => `${n} ${n === 1 ? "story" : "stories"}`,
  storiesAbout: (n: number, sources: number) => `${n} stories · ${sources} ${sources === 1 ? "newsroom" : "newsrooms"}`,
  clearFilters: "Clear filters",
  noMatch: "No stories match.",
  noMatchHint: "Try another word or source, or clear the filters.",
  showMore: "Show more stories",
  left: (n: number) => `${n} left`,
  save: "Save story",
  unsave: "Remove from saved",
  saved: "Saved",
  savedTitle: "Saved stories",
  savedEmpty: "Nothing saved yet. Tap the bookmark on any story to keep it here, even offline.",
  backToTop: "Back to top",
  festive: "Festive decorations",
  festiveOff: (name: string) => `Turn off ${name} decorations`,
  festiveOn: (name: string) => `Turn on ${name} decorations`,
  edition: "Edition",
  quiet: "No stories right now.",
  quietHint: "None of the newsrooms could be reached. Try again in a few minutes.",
  skippedNote: (names: string) => `Couldn't reach ${names} just now. Showing stories from the other newsrooms.`,
  justNow: "Just now",
  minutesAgo: (n: number) => `${n}m ago`,
  hoursAgo: (n: number) => `${n}h ago`,
  daysAgo: (n: number) => `${n}d ago`,
  city: "Kathmandu",
  opensSource: (source: string) => `(opens ${source})`,
  frontTitle: "Nepal's headlines in one place",
  installTitle: "Add Nepal News Live to your home screen",
  installBody: "Open the latest headlines in one tap. Saved stories work offline.",
  installIos: "Tap the Share button, then “Add to Home Screen”.",
  install: "Install",
  notNow: "Not now",
  gotIt: "Got it",
  offlineTitle: "You're offline",
  offlineBody: "New headlines will load when you're back online. Your saved stories are below.",
  retry: "Try again",
  newerHeadlines: "Newer headlines are ready",
  refresh: "Refresh",
  market: {
    label: "Today in Nepal",
    today: "Today",
    nepse: "NEPSE",
    gold: "Gold",
    silver: "Silver",
    usd: "USD",
    inr: "INR 100",
    rs: "Rs",
    perTola: "/tola",
    up: "up",
    down: "down",
    points: (n: string) => `${n} points`,
    goldNote: "Hallmark gold, per tola (FENEGOSIDA)",
    silverNote: "Silver, per tola (FENEGOSIDA)",
    forexNote: (buy: string, sell: string, date: string) => `Nepal Rastra Bank, ${date}: buy ${buy}, sell ${sell}`,
    highLow: (high: string, low: string) => `High ${high}° · Low ${low}°`,
    weather: {
      clear: "Clear",
      partly: "Partly cloudy",
      cloudy: "Cloudy",
      fog: "Fog",
      rain: "Rain",
      snow: "Snow",
      storm: "Thunderstorm",
    },
  },
};

type Strings = typeof en;

const ne: Strings = {
  topStory: "मुख्य समाचार",
  latest: "ताजा समाचार",
  trending: "ट्रेन्डिङ",
  trendingNote: "पछिल्लो २४ घण्टामा सबैभन्दा धेरै समाचार आएका विषय",
  breaking: "ब्रेकिङ",
  readOn: (source) => `${source}मा पढ्नुहोस्`,
  moreFrom: (source) => `${source}का थप समाचार`,
  alsoCovered: "अरू स्रोतमा पनि",
  englishVersion: "अंग्रेजी संस्करण",
  nepaliVersion: "नेपाली संस्करण",
  andMore: (n) => `र अरू ${nepaliDigits(n)} स्रोत`,
  allStories: "सबै समाचार",
  storiesTitle: "सबै समाचार",
  updated: (time) => `${time} बजे अपडेट`,
  search: "समाचार खोज्नुहोस्",
  searchPlaceholder: "समाचार खोज्नुहोस्",
  allSources: "सबै स्रोत",
  sourceFilter: "स्रोत छान्नुहोस्",
  desks: "समाचार विधा",
  storyCount: (n) => `${nepaliDigits(n)} समाचार`,
  storiesAbout: (n, sources) => `${nepaliDigits(n)} समाचार · ${nepaliDigits(sources)} न्युजरुम`,
  clearFilters: "फिल्टर हटाउनुहोस्",
  noMatch: "कुनै समाचार भेटिएन।",
  noMatchHint: "अर्को शब्द वा स्रोत प्रयोग गर्नुहोस्, वा फिल्टर हटाउनुहोस्।",
  showMore: "थप समाचार",
  left: (n) => `${nepaliDigits(n)} बाँकी`,
  save: "समाचार सुरक्षित गर्नुहोस्",
  unsave: "सुरक्षितबाट हटाउनुहोस्",
  saved: "सुरक्षित",
  savedTitle: "सुरक्षित समाचार",
  savedEmpty: "अहिलेसम्म केही सुरक्षित छैन। कुनै पनि समाचारको बुकमार्क थिच्नुहोस्, अफलाइनमा पनि यहीँ भेटिन्छ।",
  backToTop: "माथि जानुहोस्",
  festive: "चाडपर्वको सजावट",
  festiveOff: (name) => `${name}को सजावट हटाउनुहोस्`,
  festiveOn: (name) => `${name}को सजावट देखाउनुहोस्`,
  edition: "संस्करण",
  quiet: "अहिले कुनै समाचार छैन।",
  quietHint: "कुनै पनि न्युजरुमसम्म पुग्न सकिएन। केही मिनेटपछि फेरि हेर्नुहोस्।",
  skippedNote: (names) => `${names}सम्म अहिले पुग्न सकिएन। अरू न्युजरुमका समाचार देखाइँदै छ।`,
  justNow: "भर्खरै",
  minutesAgo: (n) => `${nepaliDigits(n)} मिनेट अघि`,
  hoursAgo: (n) => `${nepaliDigits(n)} घण्टा अघि`,
  daysAgo: (n) => `${nepaliDigits(n)} दिन अघि`,
  city: "काठमाडौं",
  opensSource: (source) => `(${source}मा खुल्छ)`,
  frontTitle: "नेपालका समाचार, एकै ठाउँमा",
  installTitle: "नेपाल न्युज लाइभ होम स्क्रिनमा राख्नुहोस्",
  installBody: "एक थिचाइमै ताजा समाचार। सुरक्षित समाचार अफलाइनमा पनि पढ्न सकिन्छ।",
  installIos: "सेयर बटन थिच्नुहोस्, अनि “Add to Home Screen” छान्नुहोस्।",
  install: "इन्स्टल",
  notNow: "अहिले होइन",
  gotIt: "बुझेँ",
  offlineTitle: "तपाईं अफलाइन हुनुहुन्छ",
  offlineBody: "इन्टरनेट जोडिएपछि नयाँ समाचार आउनेछ। तपाईंका सुरक्षित समाचार तल छन्।",
  retry: "फेरि प्रयास गर्नुहोस्",
  newerHeadlines: "नयाँ समाचार आएका छन्",
  refresh: "हेर्नुहोस्",
  market: {
    label: "आजको नेपाल",
    today: "आज",
    nepse: "नेप्से",
    gold: "सुन",
    silver: "चाँदी",
    usd: "डलर",
    inr: "भारु १००",
    rs: "रु",
    perTola: "/तोला",
    up: "बढ्यो",
    down: "घट्यो",
    points: (n) => `${n} अंक`,
    goldNote: "छापावाल सुन, प्रतितोला (नेपाल सुनचाँदी व्यवसायी महासंघ)",
    silverNote: "चाँदी, प्रतितोला (नेपाल सुनचाँदी व्यवसायी महासंघ)",
    forexNote: (buy, sell, date) => `नेपाल राष्ट्र बैंक, ${date}: खरिद ${buy}, बिक्री ${sell}`,
    highLow: (high, low) => `अधिकतम ${high}° · न्यूनतम ${low}°`,
    weather: {
      clear: "सफा",
      partly: "आंशिक बदली",
      cloudy: "बदली",
      fog: "कुहिरो",
      rain: "वर्षा",
      snow: "हिमपात",
      storm: "चट्याङ",
    },
  },
};

export const strings: Record<Locale, Strings> = { en, ne };
