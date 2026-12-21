import { Arrival } from "@/components/island/arrival/Arrival";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "Drift",
  description:
    "Step into two product design decisions with Akhil Vanga, then explore his illustrated island at your own pace.",
  path: "/drift",
});

export default function DriftRoute() {
  return <Arrival />;
}
