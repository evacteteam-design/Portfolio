import { UXArchitectPage } from "@/components/UXArchitectPage";
import { createPageMetadata } from "@/lib/seo";
import { getVisitorLimit } from "@/lib/ux-architect-limits";

export const metadata = createPageMetadata({
  title: "Product Planner | From a business problem to a first release",
  description:
    "Compare options, decide what belongs in the first release and share a plan with user stories, acceptance criteria and editable wireframes. Built by Akhil Vanga.",
  path: "/ux-architect",
});

export default function UXArchitectRoute() {
  return <UXArchitectPage visitorLimit={getVisitorLimit()} />;
}
