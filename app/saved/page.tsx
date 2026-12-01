import type { Metadata } from "next";
import { Bookmark } from "@/components/icons";
import { SavedList } from "@/components/saved-list";

export const metadata: Metadata = {
  title: "Saved stories",
  robots: { index: false, follow: true },
};

export default function SavedPage() {
  return (
    <section className="wrap pt-10 pb-8 lg:pt-14">
      <div className="border-b border-line pb-3">
        <h1 className="flex items-center gap-3 font-serif text-[clamp(1.6rem,1.3rem+1vw,2.3rem)] leading-tight font-medium">
          <Bookmark className="size-[0.85em] shrink-0 text-accent" fill="currentColor" />
          <span>
            Saved stories <span lang="ne" className="text-muted">· सुरक्षित समाचार</span>
          </span>
        </h1>
        <p className="mt-1 text-[0.875rem] text-muted">Stored on this device only. Readable offline.</p>
      </div>
      <div className="mt-8">
        <SavedList />
      </div>
    </section>
  );
}
