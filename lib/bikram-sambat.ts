// Bikram Sambat (BS), Nepal's official calendar. Its month lengths follow the
// astronomical calendar and can't be computed by formula, so they come from a
// published table (taken from nepali-date-converter). Small enough to run in
// the browser, so the date in the header flips at midnight without a reload.

const FIRST_YEAR = 2080;
/** 1 Baisakh 2080 = 14 April 2023. */
const EPOCH = Date.UTC(2023, 3, 14);
const DAY = 86_400_000;

// One string per year, one digit per month: days in the month minus 29.
const TABLE = [
  "232321110011", // 2080
  "232321110102",
  "223222101011",
  "223222101011",
  "223221110111",
  "232312110111", // 2085
  "132321110111",
  "223222110111",
  "123312110111",
  "132321110111",
  "132321110111", // 2090
];

export const BS_MONTHS = {
  en: ["Baisakh", "Jestha", "Asar", "Shrawan", "Bhadra", "Asoj", "Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra"],
  ne: ["बैशाख", "जेठ", "असार", "साउन", "भदौ", "असोज", "कात्तिक", "मंसिर", "पुस", "माघ", "फागुन", "चैत"],
};

export type BsDate = { year: number; month: number; day: number };

/** The years the table covers. */
export const BS_YEARS = { first: FIRST_YEAR, last: FIRST_YEAR + TABLE.length - 1 };

/**
 * The Gregorian date (as a UTC midnight timestamp) of a BS date. Null outside
 * the table or for a day the month doesn't have.
 */
export function fromBikramSambat(year: number, month: number, day: number): number | null {
  const y = year - FIRST_YEAR;
  if (y < 0 || y >= TABLE.length || month < 1 || month > 12 || day < 1 || day > 29 + Number(TABLE[y][month - 1])) return null;
  let days = day - 1;
  for (let i = 0; i < y; i++) for (let m = 0; m < 12; m++) days += 29 + Number(TABLE[i][m]);
  for (let m = 0; m < month - 1; m++) days += 29 + Number(TABLE[y][m]);
  return EPOCH + days * DAY;
}

/**
 * The BS date for a Gregorian calendar date (month 1–12). Null outside
 * 2080–2090 BS (April 2023 to April 2034).
 */
export function toBikramSambat(year: number, month: number, day: number): BsDate | null {
  let days = Math.round((Date.UTC(year, month - 1, day) - EPOCH) / DAY);
  if (days < 0) return null;
  for (let y = 0; y < TABLE.length; y++) {
    for (let m = 0; m < 12; m++) {
      const length = 29 + Number(TABLE[y][m]);
      if (days < length) return { year: FIRST_YEAR + y, month: m + 1, day: days + 1 };
      days -= length;
    }
  }
  return null;
}
