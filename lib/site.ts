// Site-wide settings. Rename the publication or move its home city here.
export const site = {
  name: "Nepal News Live",
  /** Where the site is served. NEXT_PUBLIC_SITE_URL overrides it (for a custom domain). */
  url: "https://nepal-news-live.onrender.com",
  /** Public repository: source code and the place to report problems. */
  repo: "https://github.com/roshan1332/Nepal-News-Live",
  /** Shown on the Contact page when set. Left empty: issues on GitHub instead. */
  email: "" as string,
  description:
    "Nepal's headlines in one place, in Nepali and English: Onlinekhabar, Setopati, BBC Nepali, The Kathmandu Post and five more newsrooms.",
  timeZone: "Asia/Kathmandu",
  timeZoneLabel: "NPT",
  home: { city: "Kathmandu", lat: 27.7172, lon: 85.324 },
} as const;

export const themeColors = { dark: "#0c0c0b", light: "#f3efe6" } as const;
