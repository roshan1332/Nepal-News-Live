/**
 * Normalise text for matching: Unicode NFC, no zero-width joiners (common in
 * Nepali text, e.g. "स‌ंसदीय"), lower case, and common Nepali spelling
 * variants folded together (काठमाडौँ/काठमाडौं, नीति/निति). Used by both the
 * server (categories, grouping) and the browser (search).
 */
export function searchable(value: string): string {
  return value
    .normalize("NFC")
    .replace(/[​-‍﻿]/g, "")
    .toLowerCase()
    .replace(/ँ/g, "ं")
    .replace(/[ीई]/g, (c) => (c === "ी" ? "ि" : "इ"))
    .replace(/[ूऊ]/g, (c) => (c === "ू" ? "ु" : "उ"));
}

const DEVANAGARI = /[ऀ-ॿ]/;

// Postpositions and plural markers that Nepali attaches to the word before
// them: "बैंकहरूको" → "बैंक", "बैठकपछि" → "बैठक". Longest first.
const NE_SUFFIXES = [
  "द्वारा", "विरुद्ध", "भित्र", "देखि", "सम्म", "सहित", "तर्फ", "माथि",
  "हरु", "लाइ", "बाट", "संग", "पछि", "अघि", "बिच", "को", "का", "कि", "मा", "ले",
].map(searchable);

/** Strips attached Nepali postpositions, repeatedly ("नेताहरूलाई" → "नेता"). */
export function stemNepali(word: string): string {
  let stem = word;
  for (let changed = true; changed; ) {
    changed = false;
    for (const suffix of NE_SUFFIXES) {
      if (stem.length - suffix.length >= 2 && stem.endsWith(suffix)) {
        stem = stem.slice(0, -suffix.length);
        changed = true;
        break;
      }
    }
  }
  return stem;
}

/**
 * Comparable words of a text: normalised, Devanagari digits as ASCII, Nepali
 * words stemmed. "बैंकहरूको ब्याजदर २०८३" → ["बैंक", "ब्याजदर", "2083"].
 */
export function terms(value: string): string[] {
  return searchable(value)
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean)
    .map((word) => (DEVANAGARI.test(word) ? stemNepali(word) : word));
}
