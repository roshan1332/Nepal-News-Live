"use client";

import { useSyncExternalStore } from "react";

// One shared 30-second clock for every timestamp on the page. The server
// snapshot is 0, so server HTML shows absolute times and the browser swaps in
// relative ones after hydration without a mismatch.

const TICK = 30_000;
const listeners = new Set<() => void>();
let timer: number | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (timer === undefined) {
    timer = window.setInterval(() => listeners.forEach((l) => l()), TICK);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer !== undefined) {
      window.clearInterval(timer);
      timer = undefined;
    }
  };
}

const getSnapshot = () => Math.floor(Date.now() / TICK) * TICK;
const getServerSnapshot = () => 0;

/** Current time rounded to 30s, or 0 during server render and hydration. */
export function useNow() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
