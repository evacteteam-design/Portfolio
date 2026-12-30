import { mkdirSync, writeFileSync } from "node:fs";
import { examples } from "../src/lib/playground.ts";
import { exportView } from "../src/lib/playground-code.ts";

// Type-check the exact snippets copied by visitors against the built package.
const folder = ".storybook/generated";
mkdirSync(folder, { recursive: true });
const views = [
  ...examples.map((item) => item.view),
  ...[4, 8].map(count => ({
    ...examples[2].view, fields: [{ label: "Location", kind: "one", required: true,
      options: Array.from({ length: count }, (_, i) => "Office " + (i + 1)) }],
  })),
  {
    title: 'A "custom" <screen>',
    action: "Send",
    fields: [{ label: "Request", kind: "text", required: true, options: [] }],
    display: "none",
    caption: "",
    data: [],
  },
  { ...examples[3].view, fields: [], action: "" },
];
for (const [index, view] of views.entries())
  writeFileSync(folder + "/example-" + index + ".tsx", exportView(view));
