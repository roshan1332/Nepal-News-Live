import { ArrowUpRight } from "@/components/icons";
import { ProsePage } from "@/components/prose-page";
import { pageMetadata } from "@/lib/seo";
import { site } from "@/lib/site";
import { SOURCES } from "@/lib/sources";

export const metadata = pageMetadata(
  "/contact",
  "Contact",
  `Report a problem, suggest a newsroom or ask about ${site.name}.`,
);

export default function ContactPage() {
  const issues = `${site.repo}/issues`;
  return (
    <ProsePage
      title="Contact"
      titleNe="सम्पर्क"
      summaryNe="गल्ती देखाउन, सुझाव दिन वा नयाँ समाचार स्रोत थप्न GitHub मा issue खोल्नुहोस्। कुनै समाचारको सामग्रीबारे भने त्यो प्रकाशित गर्ने संस्थालाई नै सम्पर्क गर्नुहोस्।"
    >
      <p>
        The quickest way to reach us is an issue on GitHub. It&apos;s public, so please don&apos;t include anything
        private.
      </p>
      <p>
        <a
          href={issues}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-bg no-underline transition-opacity hover:opacity-85"
        >
          Open an issue on GitHub
          <ArrowUpRight className="size-4" />
        </a>
      </p>
      {site.email && (
        <p>
          Or email <a href={`mailto:${site.email}`}>{site.email}</a>.
        </p>
      )}

      <h2>Good reasons to write</h2>
      <ul>
        <li>Something looks broken, or a story is in the wrong section or grouped with the wrong story.</li>
        <li>A newsroom you&apos;d like to see added.</li>
        <li>You run one of these newsrooms and want your stories shown differently, or not at all.</li>
        <li>A question about privacy.</li>
      </ul>

      <h2>About a news story</h2>
      <p>
        We only show headlines and short summaries. For a correction or a question about an article, contact the newsroom
        that published it:
      </p>
      <ul>
        {SOURCES.map((s) => (
          <li key={s.id}>
            <a href={s.home} target="_blank" rel="noopener noreferrer">
              {s.name}
            </a>{" "}
            <span lang="ne" className="text-muted">
              {s.nameNe}
            </span>
          </li>
        ))}
      </ul>
    </ProsePage>
  );
}
