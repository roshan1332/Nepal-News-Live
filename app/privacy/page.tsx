import Link from "next/link";
import { ProsePage } from "@/components/prose-page";
import { pageMetadata } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata = pageMetadata(
  "/privacy",
  "Privacy",
  `${site.name} has no accounts, ads, analytics or tracking cookies. Saved stories and settings stay on your device.`,
);

export default function PrivacyPage() {
  return (
    <ProsePage
      title="Privacy"
      titleNe="गोपनीयता"
      summaryNe="यो साइटमा खाता, विज्ञापन, एनालिटिक्स वा ट्र्याकिङ कुकी छैन। तपाईंले सुरक्षित गरेका समाचार र रोजेको थिम तपाईंकै डिभाइसमा मात्र रहन्छन्।"
      updated="1 December 2026"
    >
      <p>
        <strong>In short:</strong> no accounts, no ads, no analytics and no tracking cookies. What you save stays on your
        device.
      </p>

      <h2>What stays on your device</h2>
      <p>Your browser&apos;s local storage keeps:</p>
      <ul>
        <li>the stories you bookmark, so the Saved page works offline;</li>
        <li>your choice of light or dark theme, and whether you turned festive decorations off;</li>
        <li>when you last closed the &ldquo;Add to home screen&rdquo; prompt, so it doesn&apos;t keep asking.</li>
      </ul>
      <p>
        The site&apos;s service worker also stores pages, scripts and images in your browser so the site loads quickly and
        works offline. None of this is sent to us. Clearing this site&apos;s data in your browser removes all of it.
      </p>

      <h2>What our server sees</h2>
      <p>
        The site is hosted on Render. Like any web server, it receives your IP address, your browser&apos;s name and the
        page you asked for, and the hosting provider may keep these in short-lived logs to run and protect the service.
        We don&apos;t add analytics or tracking on top of that.
      </p>
      <p>
        News feeds, market figures and the weather are fetched by our server, not your browser, so those services
        don&apos;t see your visit.
      </p>

      <h2>Other sites</h2>
      <ul>
        <li>Headlines link to the publishers&apos; own sites. Once you follow a link, that site&apos;s privacy policy applies.</li>
        <li>
          Most photos are resized and served by our server. A few load straight from the publisher&apos;s servers, which
          then see your IP address just as they would on their own site.
        </li>
      </ul>

      <h2>Questions</h2>
      <p>
        Ask through the <Link href="/contact">Contact</Link> page.
      </p>
    </ProsePage>
  );
}
