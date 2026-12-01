"use client";

import { useEffect } from "react";
import { themeColors } from "@/lib/site";
import { setTheme, useIsDark } from "@/lib/use-theme";
import { Moon, Sun } from "./icons";

export function ThemeToggle() {
  const dark = useIsDark();

  // Keep the mobile browser's toolbar colour in step with the page.
  useEffect(() => {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", dark ? themeColors.dark : themeColors.light);
  }, [dark]);

  return (
    <button
      type="button"
      onClick={() => setTheme(!dark)}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="group grid size-9 place-items-center rounded-full text-ink transition-colors hover:bg-surface"
    >
      <Sun className="hidden size-4 dark:block" />
      <Moon className="size-4 dark:hidden" />
    </button>
  );
}
