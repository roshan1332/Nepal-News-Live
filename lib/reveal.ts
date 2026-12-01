"use client";

import { useEffect, type RefObject } from "react";

type GsapModules = {
  gsap: typeof import("gsap").gsap;
  ScrollTrigger: typeof import("gsap/ScrollTrigger").ScrollTrigger;
};

let modules: Promise<GsapModules> | null = null;

/** GSAP + ScrollTrigger, loaded on first use so they stay off the critical path. */
export function loadGsap() {
  modules ??= Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
    ([{ gsap }, { ScrollTrigger }]) => {
      gsap.registerPlugin(ScrollTrigger);
      return { gsap, ScrollTrigger };
    },
  );
  return modules;
}

function markRevealed(elements: Element[]) {
  for (const el of elements) {
    el.setAttribute("data-revealed", "");
    (el as HTMLElement).style.removeProperty("opacity");
    (el as HTMLElement).style.removeProperty("visibility");
    (el as HTMLElement).style.removeProperty("transform");
    (el as HTMLElement).style.removeProperty("translate");
  }
}

/**
 * Fades and lifts each `[data-reveal]` element inside `ref` as it scrolls into
 * view; ones already on screen animate at once in a stagger. Re-runs when
 * `key` changes (new filters, "show more") and only touches elements that
 * haven't been revealed yet, so existing cards never flicker.
 *
 * CSS hides unrevealed elements only when JS runs (html.js) and motion is
 * allowed, so nothing is lost without JavaScript.
 */
export function useScrollReveal(ref: RefObject<HTMLElement | null>, key?: unknown) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]:not([data-revealed])")).filter(
      (el) => el.offsetParent !== null,
    );
    if (items.length === 0) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      markRevealed(items);
      return;
    }

    let cancelled = false;
    const triggers: { kill: () => void }[] = [];

    loadGsap()
      .then(({ gsap, ScrollTrigger }) => {
        if (cancelled) return;
        const reveal = (batch: Element[]) =>
          gsap.fromTo(
            batch,
            { autoAlpha: 0, y: 10 },
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.45,
              ease: "power2.out",
              stagger: 0.03,
              overwrite: true,
              onComplete: () => markRevealed(batch),
            },
          );

        const fold = window.innerHeight * 0.96;
        const visible = items.filter((el) => el.getBoundingClientRect().top < fold);
        const below = items.filter((el) => el.getBoundingClientRect().top >= fold);
        if (visible.length) reveal(visible);
        if (below.length) {
          triggers.push(...ScrollTrigger.batch(below, { start: "top 96%", once: true, onEnter: reveal }));
        }
      })
      .catch(() => markRevealed(items));

    return () => {
      cancelled = true;
      triggers.forEach((t) => t.kill());
    };
  }, [ref, key]);
}
