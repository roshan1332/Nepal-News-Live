"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/lib/use-locale";

/** True when the service worker answered this page load with a saved copy. */
function servedFromSavedCopy() {
  const nav = performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined;
  return Boolean(nav?.serverTiming?.some((entry) => entry.name === "sw-saved"));
}

/**
 * Registers /sw.js (offline page, cached assets and images) in production.
 * Skipped in development so hot reloading never serves stale files.
 *
 * When the server was too slow and the worker showed a saved copy instead,
 * this waits for the server to answer and then offers "Newer headlines are
 * ready · Refresh".
 */
export function ServiceWorker() {
  const { t } = useLocale();
  const [newer, setNewer] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const register = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
        // Not fatal: the site works the same without it.
      });
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);

  useEffect(() => {
    if (!servedFromSavedCopy()) return;
    const controller = new AbortController();
    // Not a navigation, so the worker lets it through to the server.
    fetch(window.location.pathname, { cache: "no-store", signal: controller.signal, headers: { accept: "text/html" } })
      .then((response) => {
        if (response.ok) setNewer(true);
      })
      .catch(() => {
        // Still offline: the saved copy is all there is.
      });
    return () => controller.abort();
  }, []);

  if (!newer) return null;
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4">
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="pointer-events-auto rounded-full bg-ink px-5 py-3 text-sm font-semibold text-bg shadow-lg shadow-black/30 transition-opacity hover:opacity-90"
      >
        {t.newerHeadlines} · <span className="underline underline-offset-4">{t.refresh}</span>
      </button>
    </div>
  );
}
