import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n";

/** Shared heading for every front-page section, so type and spacing match. */
export function SectionHeading({
  id,
  title,
  locale,
  note,
  action,
}: {
  id: string;
  title: string;
  locale: Locale;
  /** One short line under the title, when the section needs explaining. */
  note?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-6 border-b border-line pb-3">
      <div className="min-w-0">
        <h2
          id={id}
          lang={locale}
          className={`font-serif text-[clamp(1.5rem,1.25rem+0.9vw,2.1rem)] font-medium ${
            locale === "ne" ? "leading-[1.35]" : "leading-[1.1] tracking-[-0.015em]"
          }`}
        >
          {title}
        </h2>
        {note && (
          <p lang={locale} className="mt-1 text-[0.875rem] text-muted">
            {note}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
