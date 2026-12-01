import type { MetadataRoute } from "next";
import { getNews } from "@/lib/feeds";
import { LANGUAGE_ALTERNATES, SITE_URL } from "@/lib/seo";

/** The three edition pages, each listing the others as language alternates. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { updatedAt } = await getNews();
  const lastModified = updatedAt ? new Date(updatedAt) : undefined;
  const languages = Object.fromEntries(
    Object.entries(LANGUAGE_ALTERNATES).map(([lang, path]) => [lang, `${SITE_URL}${path}`]),
  );

  return [
    { path: "/", priority: 1 },
    { path: "/ne", priority: 0.9 },
    { path: "/en", priority: 0.9 },
  ].map(({ path, priority }) => ({
    url: `${SITE_URL}${path === "/" ? "" : path}`,
    lastModified,
    changeFrequency: "hourly" as const,
    priority,
    alternates: { languages },
  }));
}
