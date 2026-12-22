import { DesignSystemCatalog } from "@/components/DesignSystemCatalog";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "React & TypeScript Design System",
  description:
    "Explore Akhil Vanga’s React and TypeScript design system. Try interactive components, compare their states and see how shared styles and keyboard controls work.",
  path: "/design-system",
});

export default function DesignSystemPage() {
  return <DesignSystemCatalog />;
}
