"use client";

import { useSyncExternalStore } from "react";
import { SEASONS, type Season } from "./seasons";

// The seasonal theme lives on <html> (set before paint by SeasonHead's
// script): data-season-today is the theme on offer, data-season the one
// applied. Readers switch decorations off and on with the festive toggle;
// the choice is remembered on this device.

const EVENT = "nnl:season";
const STORAGE_KEY = "nnl:festive";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

// One string, so React compares snapshots by value.
const read = () => {
  const d = document.documentElement;
  return `${d.getAttribute("data-season") ?? ""}|${d.getAttribute("data-season-today") ?? ""}`;
};

const find = (id: string) => SEASONS.find((s) => s.id === id) ?? null;

/** The applied theme and the theme on offer today. Both null during server render. */
export function useSeason(): { active: Season | null; today: Season | null } {
  const [active, today] = useSyncExternalStore(subscribe, read, () => "|").split("|");
  return { active: find(active), today: find(today) };
}

/** Festive decorations on or off (only when a theme is on offer). */
export function toggleFestive() {
  const d = document.documentElement;
  const today = d.getAttribute("data-season-today");
  if (!today) return;
  const turnOn = !d.hasAttribute("data-season");
  try {
    if (turnOn) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, "off");
  } catch {
    // Storage unavailable: the change still applies to this page.
  }
  if (turnOn) d.setAttribute("data-season", today);
  else d.removeAttribute("data-season");
  window.dispatchEvent(new Event(EVENT));
}
