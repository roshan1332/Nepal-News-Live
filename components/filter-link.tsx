"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { DEFAULT_FILTERS, filtersToQuery, scrollToStories, setFilters, type Filters } from "@/lib/filters";
import { anchor, editionFromPath, editionPath } from "@/lib/i18n";

/**
 * Link that applies a filter to the story list (a desk, a source, a trending
 * topic). On an edition page it filters in place and scrolls to the list;
 * from any other page it opens the filtered front page.
 */
export function FilterLink({
  filter,
  className,
  children,
  lang,
  title,
}: {
  filter: Partial<Filters>;
  className?: string;
  children: ReactNode;
  lang?: string;
  title?: string;
}) {
  const pathname = usePathname() ?? "/";
  const edition = editionFromPath(pathname);
  const home = editionPath(edition);
  const onFront = pathname === home;

  return (
    <Link
      href={`${home}${filtersToQuery(filter)}#${anchor("stories", edition)}`}
      className={className}
      lang={lang}
      title={title}
      onClick={(event) => {
        if (!onFront) return;
        event.preventDefault();
        setFilters({ ...DEFAULT_FILTERS, ...filter });
        scrollToStories(edition);
      }}
    >
      {children}
    </Link>
  );
}
