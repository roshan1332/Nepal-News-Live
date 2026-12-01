import type { ReactNode } from "react";

/**
 * A plain reading page (About, Privacy, Contact): an English title with its
 * Nepali name, a short Nepali summary, then the body. Body elements get the
 * site's reading styles from the `prose-body` rules in globals.css.
 */
export function ProsePage({
  title,
  titleNe,
  summaryNe,
  updated,
  children,
}: {
  title: string;
  titleNe: string;
  summaryNe: string;
  updated?: string;
  children: ReactNode;
}) {
  return (
    <article className="wrap max-w-[46rem] pt-10 pb-8 lg:pt-16">
      <header className="border-b border-line pb-6">
        <h1 className="font-serif text-[clamp(2rem,1.5rem+2vw,3.2rem)] leading-[1.05] font-medium tracking-[-0.02em]">
          {title} <span lang="ne" className="text-muted">· {titleNe}</span>
        </h1>
        <p lang="ne" className="mt-4 text-[1.02rem] leading-[1.75] text-ink-soft">
          {summaryNe}
        </p>
        {updated && <p className="mt-3 text-[0.8125rem] text-muted">Last updated {updated}</p>}
      </header>
      <div className="prose-body mt-8">{children}</div>
    </article>
  );
}
