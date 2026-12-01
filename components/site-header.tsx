import { DeskNav, EditionSwitch, SavedLink, SearchButton } from "./header-controls";
import { LocalClock } from "./local-clock";
import { ThemeToggle } from "./theme-toggle";
import { Wordmark } from "./wordmark";

/**
 * Sticky bar: wordmark, desks, edition switch, search, saved, theme.
 * Below 1024px the desks and edition switch move to a second, scrollable row.
 */
export function SiteHeader() {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-xl backdrop-saturate-150">
        <div className="wrap flex h-14 items-center gap-5">
          <Wordmark />
          <DeskNav className="hidden lg:block" />
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <LocalClock />
            <EditionSwitch className="mr-2 hidden lg:flex" />
            <SearchButton />
            <SavedLink />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="border-b border-line lg:hidden">
        <div className="wrap flex items-center gap-3 py-1.5">
          <EditionSwitch />
          <span className="h-5 w-px shrink-0 bg-line-strong" aria-hidden />
          <DeskNav scroll className="min-w-0 flex-1" />
        </div>
      </div>
    </>
  );
}
