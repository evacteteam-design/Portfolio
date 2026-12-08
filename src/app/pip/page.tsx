import { PipExperience } from "@/components/pip/PipExperience";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "Meet Pip, an Interactive Guide",
  description:
    "Meet Pip, a tiny space probe. Fly through a hand-drawn orbit above a painted Earth, explore glowing stars and ask about Akhil's work.",
  path: "/pip",
});

export default function PipRoute() {
  return <PipExperience />;
}
