// Seasonal themes: one place to say when each runs and how it looks.
//
// The site picks the first theme in this list whose dates include today
// (in Kathmandu time), so festivals come before the broad seasons. A theme
// changes three things only: the accent colour, a decoration along the
// bottom of the header, and one small animation in the header. Story text,
// cards and the red "Breaking" banner never change.
//
// Preview any theme with ?theme=<id> (for example /?theme=tihar), or see the
// site without one with ?theme=none. Readers can switch decorations off with
// the sparkle button in the header, and they switch off by themselves while a
// major breaking story (deaths or a disaster, covered by several newsrooms)
// is on the front page. Check colours with `npm run check:themes`.
//
// Keep this file free of imports: the contrast check reads it directly.
//
// ┌─────────────────────────────────────────────────────────────────────────┐
// │ REMINDER: UPDATE ONCE A YEAR                                            │
// │ Holi, Dashain and Tihar follow the lunar calendar, so their dates move  │
// │ every year and can't be calculated here. Each January–February, when    │
// │ Nepal's official calendar for the coming Bikram Sambat year comes out,  │
// │ add the next year's dates to their `dates` lists below. The server log  │
// │ prints "[seasons] … has no upcoming dates" when a list runs out.        │
// │ The 2027 dates below are provisional (from published projections).     │
// │ Check them against the official 2084 BS calendar.                       │
// └─────────────────────────────────────────────────────────────────────────┘

export type SeasonId = "tihar" | "dashain" | "holi" | "new-year" | "maghe-sankranti" | "christmas" | "monsoon";

/** Static decoration hanging along the bottom of the header. */
export type Garland = "lights" | "marigold" | "kite-string" | "powder" | "bunting" | "sun" | "waves";

/** The one animation, inside the header. Short, transform/opacity only. */
export type Animation = "snow" | "diyas" | "kites" | "bursts" | "sparkles" | "shimmer" | "rain";

/** When a theme runs. Dates are inclusive. */
export type SeasonDates =
  /** The same Gregorian dates every year, "MM-DD". May run over New Year. */
  | { every: { from: string; to: string } }
  /** Around a Bikram Sambat date each year (month 1 = Baisakh), e.g. 1 Magh. */
  | { bs: { month: number; day: number; daysBefore: number; daysAfter: number } }
  /** Lunar festivals: one [from, to] pair ("YYYY-MM-DD") per year. Update yearly. */
  | { dates: Record<number, [string, string]> };

export type Season = {
  id: SeasonId;
  name: string;
  nameNe: string;
  when: SeasonDates;
  /** Accent for each colour mode, and the text colour used on top of it. */
  light: { accent: string; accentInk: string };
  dark: { accent: string; accentInk: string; bg?: string; surface?: string; elevated?: string };
  /** Decoration colours. Decorative only: no text ever sits on them. */
  palette: string[];
  garland: Garland;
  animation: Animation;
};

export const SEASONS: Season[] = [
  {
    id: "tihar",
    name: "Tihar",
    nameNe: "तिहार",
    // Kag Tihar to Bhai Tika.
    when: {
      dates: {
        2027: ["2027-10-27", "2027-10-31"], // provisional: Laxmi Puja 29 Oct, Bhai Tika 31 Oct
      },
    },
    light: { accent: "#a84300", accentInk: "#fff8f0" },
    // A warmer night: the dark theme's paper turns a deep lamp-lit brown.
    dark: { accent: "#ffa53d", accentInk: "#140d07", bg: "#120d09", surface: "#1b140e", elevated: "#241a12" },
    palette: ["#f28c1b", "#f7c331", "#ffd27a", "#c0392b"],
    garland: "marigold",
    animation: "diyas",
  },
  {
    id: "dashain",
    name: "Dashain",
    nameNe: "दशैं",
    // Ghatasthapana to Kojagrat Purnima.
    when: {
      dates: {
        2027: ["2027-09-30", "2027-10-14"], // provisional: Vijaya Dashami 9 or 10 Oct
      },
    },
    light: { accent: "#b3221b", accentInk: "#fff8f0" },
    dark: { accent: "#ff7062", accentInk: "#0c0c0b" },
    palette: ["#d7263d", "#e3a924", "#2b6cb0", "#f46036"],
    garland: "kite-string",
    animation: "kites",
  },
  {
    id: "holi",
    name: "Holi",
    nameNe: "होली",
    // The week up to Fagu Purnima, through the Terai's Holi the day after.
    when: {
      dates: {
        2027: ["2027-03-16", "2027-03-22"], // provisional: hills 21 Mar, Terai 22 Mar
      },
    },
    light: { accent: "#a8127a", accentInk: "#fff8f0" },
    dark: { accent: "#f47cc0", accentInk: "#0c0c0b" },
    palette: ["#e91e63", "#ffb300", "#00a86b", "#1e88e5", "#8e24aa"],
    garland: "powder",
    animation: "bursts",
  },
  {
    id: "new-year",
    name: "Nepali New Year",
    nameNe: "नयाँ वर्ष",
    // 1 Baisakh, with the day before and two after.
    when: { bs: { month: 1, day: 1, daysBefore: 1, daysAfter: 2 } },
    light: { accent: "#9b1b30", accentInk: "#fff8f0" },
    dark: { accent: "#f2697f", accentInk: "#0c0c0b" },
    palette: ["#c41e3a", "#d4a72c", "#f3e2b3"],
    garland: "bunting",
    animation: "sparkles",
  },
  {
    id: "maghe-sankranti",
    name: "Maghe Sankranti",
    nameNe: "माघे संक्रान्ति",
    // 1 Magh (mid-January), with two days before and one after.
    when: { bs: { month: 10, day: 1, daysBefore: 2, daysAfter: 1 } },
    light: { accent: "#9e4500", accentInk: "#fff8f0" },
    dark: { accent: "#f5a524", accentInk: "#0c0c0b" },
    palette: ["#e8a317", "#e8711a", "#f3d9a4"],
    garland: "sun",
    animation: "shimmer",
  },
  {
    id: "christmas",
    name: "Christmas and winter",
    nameNe: "क्रिसमस र जाडो",
    when: { every: { from: "12-01", to: "01-05" } },
    light: { accent: "#a4161a", accentInk: "#fff8f0" },
    dark: { accent: "#f2555a", accentInk: "#0c0c0b" },
    // Deep red, pine green, a little gold.
    palette: ["#d42a3a", "#2e8b57", "#e0b13a"],
    garland: "lights",
    animation: "snow",
  },
  {
    id: "monsoon",
    name: "Monsoon",
    nameNe: "बर्खा",
    when: { every: { from: "06-01", to: "08-31" } },
    light: { accent: "#0b6a6a", accentInk: "#f4fbfa" },
    dark: { accent: "#4fd1c5", accentInk: "#0c0c0b" },
    palette: ["#2a9d8f", "#3a86c8", "#8ecae6"],
    garland: "waves",
    animation: "rain",
  },
];

export const SEASON_IDS = SEASONS.map((s) => s.id);
