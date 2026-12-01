// Checks every seasonal theme's colours against WCAG 2.2 contrast minimums,
// in light and dark mode. Run with `npm run check:themes`; exits 1 on failure.
//
// What each check covers:
//   accent on page / surface / raised   3:1  focus rings, tab underline, saved icon
//   text on accent                      4.5:1  saved-count badge, skip link
//   body text on a warmer dark paper    4.5:1  only for themes that change it
//   text on the hero's seasonal glow    4.5:1  muted text where the glow is strongest

import { readFileSync } from "node:fs";
import { SEASONS } from "../lib/seasons.ts";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

/** CSS custom properties declared in the first block that starts with `selector {`. */
function tokens(selector) {
  const start = css.indexOf(`${selector} {`);
  const block = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
}

const base = { light: tokens(":root"), dark: tokens(".dark") };
/** Strength of the hero glow per mode; keep in sync with `.season-hero` in globals.css. */
const GLOW = { light: 0.06, dark: 0.12 };

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const channel = (v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex) => {
  const [r, g, b] = rgb(hex).map(channel);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const mix = (over, under, alpha) =>
  "#" + rgb(over).map((v, i) => Math.round(v * alpha + rgb(under)[i] * (1 - alpha)).toString(16).padStart(2, "0")).join("");

const failures = [];
const rows = [];

for (const season of SEASONS) {
  for (const mode of ["light", "dark"]) {
    const theme = season[mode];
    const paper = {
      bg: theme.bg ?? base[mode].bg,
      surface: theme.surface ?? base[mode].surface,
      elevated: theme.elevated ?? base[mode].elevated,
    };
    const checks = [
      ["accent on page", contrast(theme.accent, paper.bg), 3],
      ["accent on surface", contrast(theme.accent, paper.surface), 3],
      ["accent on raised", contrast(theme.accent, paper.elevated), 3],
      ["text on accent", contrast(theme.accentInk, theme.accent), 4.5],
      ["muted on hero glow", contrast(base[mode].muted, mix(season.palette[0], paper.bg, GLOW[mode])), 4.5],
    ];
    if (theme.bg || theme.surface || theme.elevated) {
      for (const text of ["ink", "ink-soft", "muted"]) {
        for (const [name, color] of Object.entries(paper)) {
          checks.push([`${text} on ${name}`, contrast(base[mode][text], color), 4.5]);
        }
      }
    }
    for (const [label, ratio, min] of checks) {
      const ok = ratio >= min;
      rows.push(`${ok ? "pass" : "FAIL"}  ${season.id.padEnd(16)} ${mode.padEnd(5)}  ${label.padEnd(20)} ${ratio.toFixed(2).padStart(5)} : 1  (needs ${min})`);
      if (!ok) failures.push(`${season.id} (${mode}): ${label} is ${ratio.toFixed(2)}:1, needs ${min}:1`);
    }
  }
}

console.log(rows.join("\n"));
console.log(`\n${SEASONS.length} themes, ${rows.length} checks, ${failures.length} failures`);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
