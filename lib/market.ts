import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";
import { site } from "./site";

// Numbers for the slim bar under the header: the NEPSE index, gold and silver,
// the Nepal Rastra Bank exchange rate and Kathmandu's weather. Each comes from
// a public JSON endpoint, is cached like the feeds, and simply drops out of
// the bar when its source is down.

const USER_AGENT = "NepalNewsLive/1.0";

export type WeatherKind = "clear" | "partly" | "cloudy" | "fog" | "rain" | "snow" | "storm";

export type MarketData = {
  /** NEPSE index; `asOf` is Nepal time ("2026-12-01T13:07:12"). */
  nepse: { value: number; change: number; percent: number; asOf: string } | null;
  /** FENEGOSIDA rates in rupees per tola (11.66 g): hallmark gold and silver. */
  gold: { perTola: number; change: number; asOf: string } | null;
  silver: { perTola: number; change: number; asOf: string } | null;
  /** Nepal Rastra Bank rates for the day: rupees per 1 USD and per 100 INR. */
  forex: { date: string; usd: { buy: number; sell: number }; inr: { buy: number; sell: number } | null } | null;
  /** Kathmandu now, °C, from Open-Meteo. */
  weather: { temp: number; high: number; low: number; kind: WeatherKind; day: boolean } | null;
};

// stale ≥ 5 minutes keeps these in the static shell, like the feeds.
const FRESH = { stale: 300, revalidate: 900, expire: 86_400 };
const DAILY = { stale: 300, revalidate: 1800, expire: 86_400 };

async function getJson(url: string): Promise<unknown> {
  // NRB's server closes connections that arrive in quick succession (the
  // build asks from many workers at once); waiting a randomised second or
  // few before trying again spreads the requests out.
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "user-agent": USER_AGENT, accept: "application/json" },
        signal: AbortSignal.timeout(8_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      if (attempt >= 3) throw err;
      await new Promise((resolve) => setTimeout(resolve, 1_000 * (attempt + 1) * (1 + Math.random())));
    }
  }
}

const num = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : Number.NaN);
const positive = (...values: number[]) => values.every((v) => Number.isFinite(v) && v > 0);

type Item<T> = () => Promise<T | null>;

/** A cached fetch that logs and returns null on any failure. */
async function attempt<T>(label: string, fn: () => Promise<T | null>): Promise<T | null> {
  try {
    const value = await fn();
    if (value === null) throw new Error("unexpected response");
    return value;
  } catch (err) {
    console.error(`[market] skipped ${label}: ${err instanceof Error ? err.message : String(err)}`);
    cacheLife("minutes");
    return null;
  }
}

async function fetchNepse(): Promise<MarketData["nepse"]> {
  "use cache";
  cacheTag("market", "market:nepse");
  return attempt("nepse", async () => {
    const data = (await getJson("https://www.nepalipaisa.com/api/GetIndexLive")) as { result?: Record<string, unknown>[] };
    const row = data.result?.find((r) => typeof r.indexName === "string" && /^nepse$/i.test(r.indexName));
    const [value, change, percent] = [num(row?.indexValue), num(row?.difference), num(row?.percentChange)];
    if (!positive(value) || !Number.isFinite(change) || !Number.isFinite(percent)) return null;
    cacheLife(FRESH);
    return { value, change, percent, asOf: typeof row?.asOfDate === "string" ? row.asOfDate : "" };
  });
}

async function fetchMetals(): Promise<Pick<MarketData, "gold" | "silver"> | null> {
  "use cache";
  cacheTag("market", "market:metals");
  return attempt("gold", async () => {
    const rows = (await getJson("https://api.fenegosida.org/api/website/v1/Dashboard/today")) as Record<string, unknown>[];
    if (!Array.isArray(rows)) return null;
    // Rate names are Nepali: "छापावाल सुन (१ तोला)", "असली चाँदी दर (१ तोला)".
    const pick = (metal: RegExp) => {
      const row = rows.find((r) => typeof r.rateType === "string" && metal.test(r.rateType) && /तोला/.test(r.rateType));
      const [today, yesterday] = [num(row?.todayBaseRatePerGram), num(row?.yestardayBaseRatePerGram)];
      if (!positive(today)) return null;
      return {
        perTola: today,
        change: positive(yesterday) ? today - yesterday : 0,
        asOf: typeof row?.todayDate === "string" ? row.todayDate : "",
      };
    };
    const gold = pick(/छापावाल सुन/);
    const silver = pick(/चाँदी/);
    if (!gold && !silver) return null;
    cacheLife(DAILY);
    return { gold, silver };
  });
}

/** "2026-12-01" for a moment, in Kathmandu. */
function nepalDate(time: number) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: site.timeZone }).format(time);
}

async function fetchForex(): Promise<MarketData["forex"]> {
  "use cache";
  cacheTag("market", "market:forex");
  return attempt("forex", async () => {
    // Last week, so weekends and holidays still have the latest published day.
    const now = Date.now();
    const [from, to] = [nepalDate(now - 6 * 86_400_000), nepalDate(now)];
    const data = (await getJson(`https://www.nrb.org.np/api/forex/v1/rates?page=1&per_page=10&from=${from}&to=${to}`)) as {
      data?: { payload?: { date?: string; rates?: { currency?: { iso3?: string; unit?: number }; buy?: unknown; sell?: unknown }[] }[] };
    };
    const days = (data.data?.payload ?? []).filter((d) => typeof d.date === "string" && Array.isArray(d.rates));
    const latest = days.sort((a, b) => (a.date! < b.date! ? 1 : -1))[0];
    const rate = (iso3: string, per: number) => {
      const r = latest?.rates?.find((x) => x.currency?.iso3 === iso3);
      const unit = r?.currency?.unit ?? 1;
      const [buy, sell] = [(Number(r?.buy) * per) / unit, (Number(r?.sell) * per) / unit];
      return positive(buy, sell) ? { buy, sell } : null;
    };
    const usd = rate("USD", 1);
    if (!latest || !usd) return null;
    cacheLife(DAILY);
    return { date: latest.date!, usd, inr: rate("INR", 100) };
  });
}

function weatherKind(code: number): WeatherKind {
  if (code <= 1) return "clear";
  if (code === 2) return "partly";
  if (code === 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95) return "storm";
  return "rain";
}

async function fetchWeather(): Promise<MarketData["weather"]> {
  "use cache";
  cacheTag("market", "market:weather");
  return attempt("weather", async () => {
    const { lat, lon } = site.home;
    const data = (await getJson(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
        "&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min" +
        `&forecast_days=1&timezone=${encodeURIComponent(site.timeZone)}`,
    )) as { current?: Record<string, unknown>; daily?: Record<string, unknown[]> };
    const [temp, code] = [num(data.current?.temperature_2m), num(data.current?.weather_code)];
    const [high, low] = [num(data.daily?.temperature_2m_max?.[0]), num(data.daily?.temperature_2m_min?.[0])];
    if (![temp, code, high, low].every(Number.isFinite)) return null;
    cacheLife(FRESH);
    return { temp, high, low, kind: weatherKind(code), day: data.current?.is_day !== 0 };
  });
}

// The last good value of each item, so a failed refresh shows slightly older
// numbers instead of a gap.
const lastGood = new Map<string, unknown>();

async function withFallback<T>(key: string, load: Item<T>): Promise<T | null> {
  try {
    const value = await load();
    if (value !== null) {
      lastGood.set(key, value);
      return value;
    }
  } catch {
    // fall through to the last good value
  }
  return (lastGood.get(key) as T | undefined) ?? null;
}

/**
 * When the bar was rendered, for today's date in the server HTML (the
 * browser switches to its own clock after loading, so a page cached
 * overnight still shows the right day).
 */
export async function renderedAt(): Promise<number> {
  "use cache";
  cacheLife(FRESH);
  return Date.now();
}

/** Everything for the bar. Items whose source failed are null. */
export const getMarket = cache(async (): Promise<MarketData> => {
  const [nepse, metals, forex, weather] = await Promise.all([
    withFallback("nepse", fetchNepse),
    withFallback("metals", fetchMetals),
    withFallback("forex", fetchForex),
    withFallback("weather", fetchWeather),
  ]);
  return { nepse, gold: metals?.gold ?? null, silver: metals?.silver ?? null, forex, weather };
});
