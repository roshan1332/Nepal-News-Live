"use client";

import type { ReactNode } from "react";
import { useNow } from "@/lib/clock";
import { formatClock, formatToday } from "@/lib/format";
import { localDigits, type Locale } from "@/lib/i18n";
import type { MarketData, WeatherKind } from "@/lib/market";
import { useLocale } from "@/lib/use-locale";

/** "2,44,000" / "२,४४,०००": South Asian digit grouping, as Nepal writes it. */
function amount(value: number, digits: number, locale: Locale) {
  const text = new Intl.NumberFormat("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
  return localDigits(text, locale);
}

/**
 * The slim bar above the header. Scrolls sideways on phones; items whose
 * source is down are left out. The date and time follow the browser's clock
 * (in Kathmandu time), so the date turns over at midnight without a reload.
 */
export function MarketStrip({ data, stamp }: { data: MarketData; stamp: number }) {
  const { locale, t } = useLocale();
  const m = t.market;
  // The server's time until hydration, then the live clock.
  const now = useNow();
  const today = formatToday(now || stamp, locale);
  const { nepse, gold, silver, forex, weather } = data;

  return (
    <aside aria-label={m.label} className="border-b border-line bg-surface text-[0.8125rem] text-ink-soft">
      {/* `relative` keeps the absolutely positioned sr-only labels inside the scroller. */}
      <dl
        lang={locale}
        className="wrap no-scrollbar relative flex h-9 items-center gap-x-5 overflow-x-auto whitespace-nowrap max-sm:[mask-image:linear-gradient(to_right,black_88%,transparent)] sm:gap-x-6"
      >
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">{m.today}</dt>
          <dd className="font-medium text-ink">
            <span className="max-sm:hidden">{today.weekday}, </span>
            {today.bs ?? today.ad}
          </dd>
          {today.bs && <dd className="text-muted">· {today.ad}</dd>}
        </div>

        {nepse && (
          <Item label={m.nepse} title={m.points(`${nepse.change >= 0 ? "+" : ""}${amount(nepse.change, 2, locale)}`)}>
            <span className="text-ink">{amount(nepse.value, 2, locale)}</span>
            <Change value={nepse.change} text={`${amount(Math.abs(nepse.percent), 2, locale)}%`} up={m.up} down={m.down} />
          </Item>
        )}

        {gold && (
          <Item label={m.gold} title={m.goldNote}>
            <span className="text-ink">
              {m.rs} {amount(gold.perTola, 0, locale)}
            </span>
            <span className="text-muted">{m.perTola}</span>
            <Change value={gold.change} text={amount(Math.abs(gold.change), 0, locale)} up={m.up} down={m.down} />
          </Item>
        )}

        {silver && (
          <Item label={m.silver} title={m.silverNote}>
            <span className="text-ink">
              {m.rs} {amount(silver.perTola, 0, locale)}
            </span>
          </Item>
        )}

        {forex && (
          <Item
            label={m.usd}
            title={m.forexNote(amount(forex.usd.buy, 2, locale), amount(forex.usd.sell, 2, locale), localDigits(forex.date, locale))}
          >
            <span className="text-ink">
              {m.rs} {amount(forex.usd.buy, 2, locale)}
            </span>
          </Item>
        )}

        {forex?.inr && (
          <Item
            label={m.inr}
            title={m.forexNote(amount(forex.inr.buy, 2, locale), amount(forex.inr.sell, 2, locale), localDigits(forex.date, locale))}
          >
            <span className="text-ink">
              {m.rs} {amount(forex.inr.buy, 2, locale)}
            </span>
          </Item>
        )}

        <Item
          label={t.city}
          title={weather ? m.highLow(localDigits(Math.round(weather.high), locale), localDigits(Math.round(weather.low), locale)) : undefined}
        >
          {/* The time is the reader's clock, so it only appears once the page is live. */}
          <span className="tabular-nums text-ink">{now ? formatClock(now, locale) : "--:--"}</span>
          {weather && (
            <>
              <WeatherIcon kind={weather.kind} day={weather.day} />
              <span className="text-ink">{localDigits(Math.round(weather.temp), locale)}°</span>
              <span className="text-muted">{m.weather[weather.kind]}</span>
            </>
          )}
        </Item>
      </dl>
    </aside>
  );
}

function Item({ label, title, children }: { label: string; title?: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-1.5" title={title}>
      <dt className="text-muted">{label}</dt>
      <dd className="flex items-center gap-1.5">{children}</dd>
    </div>
  );
}

/** ▲ 0.22% in green or ▼ 5,100 in red; flat shows nothing. */
function Change({ value, text, up, down }: { value: number; text: string; up: string; down: string }) {
  if (value === 0) return null;
  const rising = value > 0;
  return (
    <span className={rising ? "text-up" : "text-down"}>
      <span aria-hidden>{rising ? "▲" : "▼"}</span>
      <span className="sr-only">{rising ? up : down} </span>
      {text}
    </span>
  );
}

function WeatherIcon({ kind, day }: { kind: WeatherKind; day: boolean }) {
  const common = {
    viewBox: "0 0 24 24",
    className: "size-4 text-muted",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (kind === "clear") {
    return day ? (
      <svg {...common}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
      </svg>
    ) : (
      <svg {...common}>
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
      </svg>
    );
  }
  if (kind === "rain" || kind === "storm") {
    return (
      <svg {...common}>
        <path d="M7 15.5a4.5 4.5 0 1 1 1.2-8.84A5.5 5.5 0 0 1 18.5 9a3.5 3.5 0 0 1-.5 6.5H7Z" />
        <path d="m9 18.5-1 2M13 18.5l-1 2M17 18.5l-1 2" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M7 18a4.5 4.5 0 1 1 1.2-8.84A5.5 5.5 0 0 1 18.5 11.5a3.25 3.25 0 0 1-.5 6.5H7Z" />
    </svg>
  );
}
