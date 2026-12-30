import { DesignSystemCatalog } from "@/components/DesignSystemCatalog";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "AI-ready design system",
  description:
    "Explore Akhil Vanga’s AI-ready design system. Generate a working screen, see why each React component was chosen and copy the code.",
  path: "/design-system",
});

export default function DesignSystemPage() {
  return <DesignSystemCatalog />;
}
