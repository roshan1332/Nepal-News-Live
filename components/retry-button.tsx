"use client";

export function RetryButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="mt-8 inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-sm font-semibold text-bg transition-opacity hover:opacity-85"
    >
      {label}
    </button>
  );
}
