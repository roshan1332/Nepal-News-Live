"use client";

import { useNow } from "@/lib/clock";
import { formatClock, formatDateline } from "@/lib/format";
import { useLocale } from "@/lib/use-locale";

export function LocalClock() {
  const now = useNow();
  const { locale, t } = useLocale();
  return (
    <p className="kicker hidden items-center gap-2.5 text-muted 2xl:flex" aria-label={t.city}>
      <span lang={locale}>{now ? formatDateline(now, locale) : ""}</span>
      <span className="h-3 w-px bg-line-strong" aria-hidden />
      <span lang={locale}>{t.city}</span>
      <span className="tabular-nums text-ink">{now ? formatClock(now, locale) : "--:--"}</span>
    </p>
  );
}
