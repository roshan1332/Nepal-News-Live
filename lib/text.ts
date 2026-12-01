/**
 * Normalise text for matching: Unicode NFC, no zero-width joiners (common in
 * Nepali text, e.g. "स‌ंसदीय"), lower case. Used by both the server
 * (category rules) and the browser (search).
 */
export function searchable(value: string): string {
  return value.normalize("NFC").replace(/[​-‍﻿]/g, "").toLowerCase();
}
