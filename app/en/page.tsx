import { FrontPage } from "@/components/front-page";
import { editionMetadata } from "@/lib/seo";

export const metadata = editionMetadata("en");

/** English edition: English-language stories only. */
export default function EnglishEditionPage() {
  return <FrontPage edition="en" />;
}
