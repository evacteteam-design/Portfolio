import { UXArchitectPage } from "@/components/UXArchitectPage";
import { createPageMetadata } from "@/lib/seo";
import { getVisitorLimit } from "@/lib/ux-architect-limits";

export const metadata = createPageMetadata({
  title: "UX Architect - From Product Idea to UX Brief",
  description:
    "A product tool designed and built by Akhil Vanga. Explore an idea through a direct answer, audience hypotheses, a user journey, and wireframe blueprints.",
  path: "/ux-architect",
});

export default function UXArchitectRoute() {
  return <UXArchitectPage visitorLimit={getVisitorLimit()} />;
}
