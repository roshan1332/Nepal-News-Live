import { fromBikramSambat } from "./bikram-sambat";
import { SEASONS, type SeasonId } from "./seasons";

/** One run of a theme: [id, first day, last day], days as "YYYY-MM-DD", inclusive. */
export type SeasonWindow = [SeasonId, string, string];

const DAY = 86_400_000;
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);

/**
 * Every theme's runs that touch the years `from`–`to`, in the order of
 * SEASONS, so the first window containing a day is the theme for that day.
 */
export function seasonWindows(from: number, to: number): SeasonWindow[] {
  const windows: SeasonWindow[] = [];
  const start = `${from}-01-01`;
  const end = `${to}-12-31`;

  for (const season of SEASONS) {
    const runs: [string, string][] = [];
    const { when } = season;

    if ("every" in when) {
      for (let year = from - 1; year <= to; year++) {
        const wraps = when.every.to < when.every.from;
        runs.push([`${year}-${when.every.from}`, `${wraps ? year + 1 : year}-${when.every.to}`]);
      }
    } else if ("bs" in when) {
      // A BS year starts in mid-April: AD year + 56 before then, + 57 after.
      for (let bsYear = from + 56; bsYear <= to + 57; bsYear++) {
        const day = fromBikramSambat(bsYear, when.bs.month, when.bs.day);
        if (day !== null) runs.push([iso(day - when.bs.daysBefore * DAY), iso(day + when.bs.daysAfter * DAY)]);
      }
    } else {
      runs.push(...Object.values(when.dates));
    }

    for (const [first, last] of runs) {
      if (last >= start && first <= end) windows.push([season.id, first, last]);
    }
  }
  return windows;
}

/** Lunar festivals with no dates after `today`: their yearly list needs updating. */
export function seasonsMissingDates(today: string): string[] {
  return SEASONS.filter((s) => "dates" in s.when && !Object.values(s.when.dates).some(([, last]) => last >= today)).map(
    (s) => s.name,
  );
}
