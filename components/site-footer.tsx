import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";
import { INFO_PAGES } from "@/lib/seo";
import { site } from "@/lib/site";
import { SOURCES } from "@/lib/sources";
import { FilterLink } from "./filter-link";

// Always underlined: these links sit next to plain text, so colour alone
// wouldn't mark them as links.
const link = "text-ink-soft underline decoration-line-strong underline-offset-4 hover:text-ink hover:decoration-ink";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="wrap grid gap-10 pt-12 pb-10 md:grid-cols-12">
        <div className="md:col-span-4">
          <Link href="/" className="font-serif text-xl font-semibold tracking-[-0.015em]">
            {site.name}
          </Link>
          <p className="mt-3 max-w-sm text-[0.9rem] leading-relaxed text-muted">{site.description}</p>
        </div>

        <nav aria-label="Sections" className="md:col-span-3">
          <h2 className="text-[0.875rem] font-semibold text-ink">Sections</h2>
          <ul className="mt-3 space-y-1.5 text-[0.9rem]">
            {CATEGORIES.map((c) => (
              <li key={c.id}>
                <FilterLink filter={{ cat: c.id }} className={link}>
                  {c.en} <span lang="ne" className="text-muted">{c.ne}</span>
                </FilterLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="md:col-span-5">
          <h2 className="text-[0.875rem] font-semibold text-ink">Sources</h2>
          <ul className="mt-3 space-y-1.5 text-[0.9rem]">
            {SOURCES.map((s) => (
              <li key={s.id}>
                <a href={s.home} target="_blank" rel="noopener noreferrer" className={link}>
                  {s.name}
                </a>{" "}
                <span lang="ne" className="text-muted">
                  {s.nameNe}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 max-w-md text-[0.8125rem] leading-relaxed text-muted">
            Headlines and summaries come from each publisher&apos;s public RSS feed. Every story links to the original
            article and belongs to its publisher. <Link href="/about" prefetch={false} className={link}>How this works</Link>
          </p>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="wrap flex flex-wrap items-center gap-x-6 gap-y-2 py-5 pb-20 text-[0.8125rem] text-muted sm:pb-5">
          <p>© {site.name}</p>
          <nav aria-label="Site">
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {INFO_PAGES.map((p) => (
                <li key={p.path}>
                  <Link href={p.path} prefetch={false} className={link}>
                    {p.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
