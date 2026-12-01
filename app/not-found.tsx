import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap max-w-[44rem] py-28 text-center sm:py-36">
      <h1 className="font-serif text-[clamp(1.8rem,1.4rem+1.8vw,2.8rem)] leading-tight font-medium">Page not found</h1>
      <p className="mx-auto mt-4 max-w-md text-muted">This page doesn&apos;t exist or has moved.</p>
      <Link
        href="/"
        className="mt-8 inline-flex rounded-full bg-ink px-5 py-3 text-sm font-semibold text-bg transition-opacity hover:opacity-85"
      >
        Go to the front page
      </Link>
    </div>
  );
}
