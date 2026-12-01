"use client";

import { useSyncExternalStore } from "react";
import type { Story } from "./types";

// Saved stories live in localStorage as full story objects (not just ids), so
// they outlive the feeds and can be read offline. Every component reading
// them stays in sync, across tabs too.

const KEY = "nnl:saved";
const EVENT = "nnl:saved-change";
const LIMIT = 200;
const EMPTY: Story[] = [];

let cachedRaw: string | null = null;
let cachedList: Story[] = EMPTY;

function read(): Story[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw === cachedRaw) return cachedList;
  cachedRaw = raw;
  try {
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    cachedList = Array.isArray(parsed) ? (parsed as Story[]) : EMPTY;
  } catch {
    cachedList = EMPTY;
  }
  return cachedList;
}

function write(list: Story[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, LIMIT)));
  } catch {
    // Storage full or disabled; nothing else to do.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) onChange();
  };
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** Saved stories, newest saved first. Empty during server render. */
export function useSaved(): Story[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function toggleSaved(story: Story) {
  const list = read();
  write(list.some((s) => s.id === story.id) ? list.filter((s) => s.id !== story.id) : [story, ...list]);
}
