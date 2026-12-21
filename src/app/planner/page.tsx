import { UXArchitectPage } from "@/components/UXArchitectPage";
import { createPageMetadata, SITE_URL } from "@/lib/seo";
import { getVisitorLimit } from "@/lib/ux-architect-limits";

const path = "/planner";
const description = "Turn customer feedback and meeting notes into an editable product plan. Compare options, choose what to build first and decide how to measure success.";

export const metadata = createPageMetadata({
  title: "Product Planner – Decide what to build first",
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
