"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="wrap max-w-[44rem] py-28 text-center sm:py-36">
      <h1 className="font-serif text-[clamp(1.8rem,1.4rem+1.8vw,2.8rem)] leading-tight font-medium">Something went wrong</h1>
      <p className="mx-auto mt-4 max-w-md text-muted">This page didn&apos;t load. Try again in a moment.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-8 inline-flex rounded-full bg-ink px-5 py-3 text-sm font-semibold text-bg transition-opacity hover:opacity-85"
      >
        Try again
      </button>
    </div>
  );
}
