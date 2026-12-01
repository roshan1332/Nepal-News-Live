import { FrontPage } from "@/components/front-page";
import { editionMetadata } from "@/lib/seo";

export const metadata = editionMetadata("all");

export default function HomePage() {
  return <FrontPage edition="all" />;
}
