"use client";

import type { CSSProperties, ReactNode } from "react";
import { useSeason } from "@/lib/season-state";
import type { Animation, Season } from "@/lib/seasons";

// The seasonal decoration inside the sticky header: one small animation
// behind the header's content, and a garland along its bottom edge (inside
// it, so nothing hangs over the Breaking banner below). Purely decorative (aria-hidden, no pointer events), drawn after the
// page loads, and gone entirely when the reader turns festive mode off.
// Motion is CSS transform/opacity only, runs a few cycles and stops, and is
// hidden or frozen for readers who prefer reduced motion (globals.css).

/** Deterministic pseudo-random numbers, so every visit looks the same. */
function seeded(seed: number) {
  let s = seed;
  return (min: number, max: number) => {
    s = (s * 16807) % 2147483647;
    return min + ((s - 1) / 2147483646) * (max - min);
  };
}

type Particle = Record<string, string | number>;

function particles(count: number, seed: number, make: (rand: ReturnType<typeof seeded>, i: number) => Particle) {
  const rand = seeded(seed);
  return Array.from({ length: count }, (_, i) => make(rand, i));
}

const px = (n: number) => `${n.toFixed(1)}px`;
const pct = (n: number) => `${n.toFixed(1)}%`;
const sec = (n: number) => `${n.toFixed(2)}s`;

// Computed once: positions, sizes, timings.
const SNOW = particles(18, 7, (r) => ({
  "--x": pct(r(1, 99)), "--s": px(r(2, 4.2)), "--dur": sec(r(4.5, 7.5)), "--delay": sec(r(0, 5)), "--dx": px(r(-14, 14)), "--o": r(0.5, 0.9).toFixed(2),
}));
const RAIN = particles(22, 11, (r) => ({ "--x": pct(r(1, 99)), "--dur": sec(r(0.7, 1.1)), "--delay": sec(r(0, 1.6)) }));
const BURSTS = particles(7, 3, (r) => ({ "--x": pct(r(6, 94)), "--y": pct(r(20, 80)), "--s": px(r(26, 46)), "--delay": sec(r(0, 2.6)) }));
const SPARKLES = particles(10, 5, (r) => ({ "--x": pct(r(3, 97)), "--y": pct(r(14, 78)), "--s": px(r(6, 10)), "--delay": sec(r(0, 3)) }));
// High in the header, above the line of text.
const KITES = [
  { "--x": "20%", "--y": "2px", "--dur": "4.2s", "--delay": "0s", "--dx": "8px" },
  { "--x": "55%", "--y": "4px", "--dur": "3.7s", "--delay": "0.6s", "--dx": "-6px" },
  { "--x": "82%", "--y": "1px", "--dur": "4.6s", "--delay": "1.1s", "--dx": "7px" },
];
const DIYAS = ["8%", "29%", "50%", "71%", "92%"];

function Layer({ animation, palette }: { animation: Animation; palette: string[] }) {
  const color = (i: number) => palette[i % palette.length];
  let items: ReactNode = null;

  switch (animation) {
    case "snow":
      items = SNOW.map((p, i) => <i key={i} style={p as CSSProperties} />);
      break;
    case "rain":
      items = RAIN.map((p, i) => <i key={i} style={{ ...p, "--c": color(i) } as CSSProperties} />);
      break;
    case "bursts":
      items = BURSTS.map((p, i) => <i key={i} style={{ ...p, "--c": color(i) } as CSSProperties} />);
      break;
    case "sparkles":
      items = SPARKLES.map((p, i) => <i key={i} style={{ ...p, "--c": color(i % 2) } as CSSProperties} />);
      break;
    case "shimmer":
      items = <i style={{ "--delay": "0.6s" } as CSSProperties} />;
      break;
    case "kites":
      items = KITES.map((p, i) => (
        <i key={i} style={p as CSSProperties}>
          <svg viewBox="0 0 14 23" width="9" height="15">
            <path d="M7 0 14 8 7 16 0 8Z" fill={color(i)} />
            <path d="M7 0v16M0 8h14" stroke="rgb(0 0 0 / .22)" strokeWidth=".8" />
            <path d="M7 16q-3 2.5 0 4t0 3" fill="none" stroke={color(i + 1)} strokeWidth="1" />
          </svg>
        </i>
      ));
      break;
    case "diyas":
      return null; // drawn on the garland instead
  }
  return (
    <div className="season-anim" data-anim={animation}>
      {items}
    </div>
  );
}

/** An SVG tile as a CSS background image. */
const tile = (w: number, h: number, body: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`)}")`;

const WIRE = "#8a8d84";

function garlandStyle({ garland, palette: [a, b, c = a, d = b, e = c] }: Season): CSSProperties {
  switch (garland) {
    case "lights": {
      const bulbs = [a, b, c]
        .map((color, i) => {
          const x = 18 + i * 36;
          return (
            `<circle cx='${x}' cy='8.5' r='4' fill='${color}' opacity='.25'/>` +
            `<rect x='${x - 1.1}' y='4.2' width='2.2' height='1.6' rx='.4' fill='${WIRE}'/>` +
            `<ellipse cx='${x}' cy='8.5' rx='2.1' ry='3' fill='${color}'/>`
          );
        })
        .join("");
      return { height: 12, backgroundImage: tile(108, 12, `<path d='M0 1Q18 9 36 1Q54 9 72 1Q90 9 108 1' fill='none' stroke='${WIRE}'/>${bulbs}`) };
    }
    case "marigold":
      return {
        height: 12,
        backgroundImage: tile(
          20,
          12,
          `<circle cx='5' cy='6' r='4.6' fill='${a}'/><circle cx='5' cy='6' r='1.6' fill='${d}' opacity='.55'/>` +
            `<circle cx='15' cy='6' r='4.6' fill='${b}'/><circle cx='15' cy='6' r='1.6' fill='${a}' opacity='.7'/>`,
        ),
      };
    case "kite-string":
      return {
        height: 10,
        backgroundImage: tile(80, 10, `<path d='M0 5Q20 9 40 5T80 5' fill='none' stroke='${a}' stroke-width='1.3'/><path d='M0 5Q20 1 40 5T80 5' fill='none' stroke='${b}' stroke-width='1.3'/>`),
      };
    case "powder":
      return {
        height: 10,
        backgroundImage: tile(
          60,
          10,
          [[6, 4, 2.4, a], [16, 7, 1.8, b], [27, 3.5, 2.2, c], [38, 6.5, 2, d], [50, 4.5, 2.4, e]]
            .map(([x, y, r, color]) => `<circle cx='${x}' cy='${y}' r='${r}' fill='${color}'/>`)
            .join(""),
        ),
      };
    case "bunting":
      return {
        height: 14,
        backgroundImage: tile(
          54,
          14,
          `<path d='M0 1.5H54' stroke='${b}'/><path d='M1 2H17L9 13Z' fill='${a}'/><path d='M19 2H35L27 13Z' fill='${b}'/><path d='M37 2H53L45 13Z' fill='${c}'/>`,
        ),
      };
    case "waves":
      return {
        height: 8,
        backgroundImage: tile(48, 8, `<path d='M0 3Q12 0 24 3T48 3' fill='none' stroke='${b}' stroke-width='1.2'/><path d='M0 6Q12 3 24 6T48 6' fill='none' stroke='${a}' stroke-width='1.2' opacity='.8'/>`),
      };
    case "sun":
      return { height: 3, backgroundImage: `linear-gradient(90deg, transparent, ${b} 12%, ${a} 50%, ${b} 88%, transparent)` };
  }
}

export function SeasonDecor() {
  const { active } = useSeason();
  if (!active) return null;

  return (
    <div aria-hidden className="season-decor" data-season-decor={active.id}>
      <Layer animation={active.animation} palette={active.palette} />
      <div className="season-garland" style={garlandStyle(active)}>
        {active.animation === "diyas" &&
          DIYAS.map((x, i) => (
            <i key={x} className="season-diya" style={{ "--x": x, "--delay": `${(i * 0.37).toFixed(2)}s` } as CSSProperties}>
              <i className="season-flame" />
              <svg viewBox="0 0 16 9" width="16" height="9">
                <path d="M1 1.5Q8 11 15 1.5Z" fill="#b8622b" />
                <path d="M1 1.5H15" stroke="#7a3d17" strokeWidth="1" />
              </svg>
            </i>
          ))}
      </div>
    </div>
  );
}
