"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { site } from "@/lib/site";

// Three.js + React Three Fiber live in their own chunk, fetched only after the
// page is idle, so they never compete with the headline for bandwidth.
const GlobeScene = dynamic(() => import("./globe-scene"), { ssr: false });

function canUseWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function GlobePanel() {
  const frameRef = useRef<HTMLDivElement>(null);
  const [load, setLoad] = useState(false);
  const [ready, setReady] = useState(false);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      rootMargin: "160px",
    });
    observer.observe(frame);

    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    // Wide screens only: on phones the panel is hidden and Three.js is never fetched.
    const wide = window.matchMedia("(min-width: 64rem)").matches;
    let idle: number | undefined;
    let timeout: number | undefined;
    if (wide && !connection?.saveData && canUseWebGL()) {
      const start = () => setLoad(true);
      // Safari has no requestIdleCallback; fall back to a short delay.
      const hasIdle = typeof window.requestIdleCallback === "function";
      if (hasIdle) idle = window.requestIdleCallback(start, { timeout: 2500 });
      else timeout = window.setTimeout(start, 600);
    }

    return () => {
      observer.disconnect();
      if (idle !== undefined) window.cancelIdleCallback(idle);
      if (timeout !== undefined) window.clearTimeout(timeout);
    };
  }, []);

  return (
    <figure className="relative mx-auto w-full max-w-[32rem]">
      <div ref={frameRef} className="relative aspect-square">
        <div
          aria-hidden
          className="globe-fallback absolute inset-[10.5%] transition-opacity duration-1000"
          style={{ opacity: ready ? 0 : 1 }}
        />

        {load && (
          <GlobeScene
            active={inView}
            onReady={() => setReady(true)}
            className={`absolute inset-0 transition-opacity duration-[1400ms] ${ready ? "opacity-100" : "opacity-0"}`}
          />
        )}
      </div>
      <figcaption className="sr-only">A slowly rotating globe centred on {site.home.city}.</figcaption>
    </figure>
  );
}
