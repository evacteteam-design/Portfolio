import { UXArchitectPage } from "@/components/UXArchitectPage";
import { createPageMetadata, SITE_URL } from "@/lib/seo";
import { getVisitorLimit } from "@/lib/ux-architect-limits";

const path = "/planner";
const description = "Bring a product question or team notes. Get a short answer, test a process change or explore an interactive prototype and an editable plan.";

export const metadata = createPageMetadata({
  title: "Product Planner – Decide what to try first",
  description,
  path,
});

const planner = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Product Planner",
  url: new URL(path, SITE_URL).href,
  description,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Any",
  author: { "@type": "Person", "@id": `${SITE_URL}/#person`, name: "Akhil Vanga", url: SITE_URL },
  isPartOf: { "@id": `${SITE_URL}/#website` },
};

export default function PlannerPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(planner).replace(/</g, "\\u003c") }}
      />
      <UXArchitectPage visitorLimit={getVisitorLimit()} />
    </>
  );
}
