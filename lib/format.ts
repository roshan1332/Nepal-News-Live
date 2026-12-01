import { localDigits, strings, type Locale } from "./i18n";
import { site } from "./site";

// Dates are assembled from numeric parts with fixed month names so the server
// and every browser produce identical strings (no hydration mismatches from
// ICU differences such as "Sep" vs "Sept").

const MONTHS = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  ne: ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"],
};
const MONTHS_LONG_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = {
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  ne: ["आइतबार", "सोमबार", "मंगलबार", "बुधबार", "बिहीबार", "शुक्रबार", "शनिबार"],
};

const partsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: site.timeZone,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  hourCycle: "h23",
});

function zoned(input: string | number) {
  const parts: Record<string, string> = {};
  for (const p of partsFormatter.formatToParts(new Date(input))) parts[p.type] = p.value;
  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);
  return {
    year,
    month,
    day,
    weekday: new Date(Date.UTC(year, month - 1, day)).getUTCDay(),
    hh: String(Number(parts.hour) % 24).padStart(2, "0"),
    mm: String(Number(parts.minute)).padStart(2, "0"),
  };
}

/** "14:05" / "१४:०५" in Kathmandu time. */
export function formatClock(input: string | number, locale: Locale = "en") {
  const z = zoned(input);
  return localDigits(`${z.hh}:${z.mm}`, locale);
}

/** "1 Dec" / "१ डिसेम्बर" */
export function formatDay(input: string | number, locale: Locale = "en") {
  const z = zoned(input);
  return `${localDigits(z.day, locale)} ${MONTHS[locale][z.month - 1]}`;
}

/** "1 Dec, 14:05" / "१ डिसेम्बर, १४:०५" */
export function formatShort(input: string | number, locale: Locale = "en") {
  const z = zoned(input);
  return `${formatDay(input, locale)}, ${localDigits(`${z.hh}:${z.mm}`, locale)}`;
}

/** "Tuesday 1 December 2026, 14:05 NPT" / "मंगलबार १ डिसेम्बर २०२६, १४:०५" */
export function formatLong(input: string | number, locale: Locale = "en") {
  const z = zoned(input);
  if (locale === "ne") {
    return `${WEEKDAYS.ne[z.weekday]} ${localDigits(z.day, "ne")} ${MONTHS.ne[z.month - 1]} ${localDigits(z.year, "ne")}, ${localDigits(`${z.hh}:${z.mm}`, "ne")}`;
  }
  return `${WEEKDAYS.en[z.weekday]} ${z.day} ${MONTHS_LONG_EN[z.month - 1]} ${z.year}, ${z.hh}:${z.mm} ${site.timeZoneLabel}`;
}

/** "Tue 1 Dec 2026" / "मंगलबार १ डिसेम्बर" */
export function formatDateline(input: string | number, locale: Locale = "en") {
  const z = zoned(input);
  if (locale === "ne") return `${WEEKDAYS.ne[z.weekday]} ${formatDay(input, "ne")}`;
  return `${WEEKDAYS.en[z.weekday].slice(0, 3)} ${z.day} ${MONTHS.en[z.month - 1]} ${z.year}`;
}

/** "Just now", "12m ago", "3h ago", "2d ago", then a short date. */
export function formatRelative(input: string, now: number, locale: Locale = "en") {
  const t = strings[locale];
  const minutes = Math.floor(Math.max(0, now - Date.parse(input)) / 60_000);
  if (minutes < 1) return t.justNow;
  if (minutes < 60) return t.minutesAgo(minutes);
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t.hoursAgo(hours);
  const days = Math.floor(hours / 24);
  if (days < 7) return t.daysAgo(days);
  return formatShort(input, locale);
}
