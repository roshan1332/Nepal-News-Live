import { FrontPage } from "@/components/front-page";
import { editionMetadata } from "@/lib/seo";

export const metadata = editionMetadata("ne");

/** नेपाली संस्करण: Nepali stories with Nepali labels and digits. */
export default function NepaliEditionPage() {
  return <FrontPage edition="ne" />;
}
