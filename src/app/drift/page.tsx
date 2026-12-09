import { IslandArrival } from "@/components/island/IslandArrival";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "Drift",
  description:
    "Explore Akhil Vanga's work, ideas and skills in Drift, a walkable island portfolio.",
  path: "/drift",
});

export default function DriftRoute() {
  return <IslandArrival />;
}
