"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/lib/use-locale";

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISSED_KEY = "nnl:install-dismissed";
const QUIET_DAYS = 14;

function recentlyDismissed() {
  try {
    const at = Number(localStorage.getItem(DISMISSED_KEY));
    return at > 0 && Date.now() - at < QUIET_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIosSafari() {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
}

/**
 * Invites readers to add the site to their home screen, after they've shown
 * some interest (scrolled a screen or stayed 25 seconds). Android and desktop
 * Chromium get the browser's install dialog; iOS Safari, which has none, gets
 * instructions. "Not now" keeps it away for two weeks.
 */
export function InstallPrompt() {
  const { locale, t } = useLocale();
  const [mode, setMode] = useState<"install" | "ios" | null>(null);
  const deferred = useRef<InstallEvent | null>(null);
  // Once closed (Not now / Got it / installed), never show again on this page.
  // The scroll listener keeps running, so every show must check this.
  const closed = useRef(false);

  useEffect(() => {
    if (isStandalone() || recentlyDismissed()) return;

    let engaged = false;
    let available: "install" | "ios" | null = null;
    const maybeShow = () => {
      // recentlyDismissed() also catches "Not now" pressed in another tab.
      if (closed.current || recentlyDismissed()) return;
      if (engaged && available) setMode(available);
    };
    const engage = () => {
      engaged = true;
      maybeShow();
    };
    const onScroll = () => {
      if (window.scrollY > window.innerHeight) engage();
    };
    const timer = window.setTimeout(() => {
      if (isIosSafari()) available = "ios";
      engage();
    }, 25_000);

    // The boot script in app/layout.tsx stores the browser's install offer on
    // window (it often fires before React hydrates) and announces it.
    const takeOffer = () => {
      const event = (window as Window & { __installEvent?: InstallEvent }).__installEvent;
      if (!event) return;
      deferred.current = event;
      available = "install";
      maybeShow();
    };
    const onInstalled = () => {
      closed.current = true;
      deferred.current = null;
      setMode(null);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("nnl:installable", takeOffer);
    window.addEventListener("appinstalled", onInstalled);
    takeOffer();
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("nnl:installable", takeOffer);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!mode) return null;

  const dismiss = () => {
    closed.current = true;
    try {
      localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    } catch {
      // Storage unavailable: it still stays closed for this visit.
    }
    setMode(null);
  };

  const install = async () => {
    const event = deferred.current;
    if (!event) return;
    closed.current = true;
    await event.prompt();
    const { outcome } = await event.userChoice;
    // The browser's offer is single-use.
    deferred.current = null;
    (window as Window & { __installEvent?: InstallEvent }).__installEvent = undefined;
    if (outcome === "dismissed") dismiss();
    else setMode(null);
  };

  return (
    <div
      role="dialog"
      aria-labelledby="install-title"
      lang={locale}
      className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-50 rounded-2xl border border-line-strong bg-elevated p-4 shadow-2xl shadow-black/40 sm:inset-x-auto sm:left-6 sm:bottom-6 sm:w-[24rem]"
    >
      <div className="flex gap-3.5">
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny static icon */}
        <img src="/icons/icon-192.png" alt="" width={44} height={44} className="size-11 shrink-0 rounded-xl" />
        <div className="min-w-0">
          <p id="install-title" className="font-serif text-[1.05rem] leading-snug font-medium text-ink">
            {t.installTitle}
          </p>
          <p className="mt-1 text-[0.875rem] leading-relaxed text-muted">{mode === "ios" ? t.installIos : t.installBody}</p>
        </div>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={dismiss} className="min-h-10 rounded-full px-4 text-sm font-medium text-muted transition-colors hover:text-ink">
          {mode === "ios" ? t.gotIt : t.notNow}
        </button>
        {mode === "install" && (
          <button
            type="button"
            onClick={install}
            className="min-h-10 rounded-full bg-ink px-5 text-sm font-semibold text-bg transition-opacity hover:opacity-85"
          >
            {t.install}
          </button>
        )}
      </div>
    </div>
  );
}
