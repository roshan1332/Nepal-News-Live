"use client";

import { usePathname } from "next/navigation";
import { editionFromPath, localeFor, strings, type Edition, type Locale } from "./i18n";

/** Edition, locale and interface strings for the current page. */
export function useLocale(): { edition: Edition; locale: Locale; t: (typeof strings)["en"] } {
  const edition = editionFromPath(usePathname() ?? "/");
  const locale = localeFor(edition);
  return { edition, locale, t: strings[locale] };
}
