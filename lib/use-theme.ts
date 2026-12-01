"use client";

import { useSyncExternalStore } from "react";
import { themeColors } from "./site";

// The theme lives on <html class="dark">, set before first paint by the inline
// script in app/layout.tsx. Components subscribe to that class directly.

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  return () => observer.disconnect();
}

const getSnapshot = () => document.documentElement.classList.contains("dark");
const getServerSnapshot = () => true;

export function useIsDark() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function setTheme(dark: boolean) {
  const root = document.documentElement;
  const apply = () => {
    root.classList.toggle("dark", dark);
    root.style.colorScheme = dark ? "dark" : "light";
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", dark ? themeColors.dark : themeColors.light);
  };
  try {
    localStorage.setItem("theme", dark ? "dark" : "light");
  } catch {
    // Private mode or storage disabled: the choice just won't persist.
  }
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce && "startViewTransition" in document) {
    document.startViewTransition(apply);
  } else {
    apply();
  }
}
