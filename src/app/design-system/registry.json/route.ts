import library from "@/lib/component-registry.json";
import { choiceGuidance, displayControls } from "@/lib/component-policy";

export const dynamic = "force-static";

export function GET() {
  return Response.json({
    package: "@akhil-vanga/design-system",
    stylesheet: "@akhil-vanga/design-system/styles.css",
    wrapper: "av-root",
    choiceGuidance,
    displayControls,
    components: Object.entries(library).map(([component, entry]) => ({
      component,
      ...entry,
      href: "/design-system#" + entry.id,
      storybookId: ("library-" + entry.section + "-" + component).toLowerCase(),
    })),
  });
}
