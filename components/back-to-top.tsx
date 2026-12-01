"use client";

import { useSyncExternalStore } from "react";
import { useLocale } from "@/lib/use-locale";

function subscribe(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  window.addEventListener("resize", onChange);
  return () => {
    window.removeEventListener("scroll", onChange);
    window.removeEventListener("resize", onChange);
  };
}

// Show once the reader is a screen and a half down the page.
const getSnapshot = () => window.scrollY > window.innerHeight * 1.5;

export function BackToTop() {
  const visible = useSyncExternalStore(subscribe, getSnapshot, () => false);
  const { locale, t } = useLocale();

  return (
    <button
      type="button"
      lang={locale}
      aria-label={t.backToTop}
      title={t.backToTop}
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      onClick={() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
        document.querySelector<HTMLElement>("header a")?.focus({ preventScroll: true });
      }}
      className={`fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 grid size-12 place-items-center rounded-full bg-ink text-bg shadow-lg shadow-black/30 transition duration-300 ease-out hover:opacity-85 sm:right-6 sm:bottom-6 ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 19V5M6 11l6-6 6 6" />
      </svg>
    </button>
  );
}
