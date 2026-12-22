import { DesignSystemCatalog } from "@/components/DesignSystemCatalog";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "React & TypeScript Design System",
  description:
    "See how Akhil Vanga built a React and TypeScript design system for Product Planner and Drift. Try the components and explore the decisions behind them.",
  path: "/design-system",
});

export default function DesignSystemPage() {
  return <DesignSystemCatalog />;
}
