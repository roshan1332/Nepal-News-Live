import type { Metadata } from "next";
import { RetryButton } from "@/components/retry-button";
import { SavedList } from "@/components/saved-list";
import { strings } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Offline",
  robots: { index: false, follow: false },
};

/** Served by the service worker when a page can't be loaded without a connection. */
export default function OfflinePage() {
  const en = strings.en;
  const ne = strings.ne;
  return (
    <section className="wrap pt-14 pb-8 lg:pt-20">
      <h1 className="font-serif text-[clamp(1.8rem,1.4rem+1.8vw,2.8rem)] leading-tight font-medium">
        {en.offlineTitle} · <span lang="ne">{ne.offlineTitle}</span>
      </h1>
      <p className="mt-4 max-w-xl text-muted">{en.offlineBody}</p>
      <p lang="ne" className="mt-1 max-w-xl text-muted">{ne.offlineBody}</p>
      <RetryButton label={`${en.retry} · ${ne.retry}`} />
      <div className="mt-14">
        <SavedList />
      </div>
    </section>
  );
}
