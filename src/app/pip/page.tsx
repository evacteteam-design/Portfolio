import { PipExperience } from "@/components/pip/PipExperience";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "Meet Pip, an Interactive Guide",
  description:
    "Meet Pip, a tiny space probe. Fly low over a hand-drawn painted planet, visit labeled buildings for each topic and ask about Akhil's work.",
  path: "/pip",
});

export default function PipRoute() {
  return <PipExperience />;
}
