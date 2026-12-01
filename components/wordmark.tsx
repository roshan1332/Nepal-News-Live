import Link from "next/link";
import { site } from "@/lib/site";

export function Wordmark() {
  return (
    <Link href="/" className="shrink-0 font-serif text-[1.35rem] leading-none font-semibold tracking-[-0.02em] text-ink">
      {site.name}
    </Link>
  );
}
