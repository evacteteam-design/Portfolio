import type { Preview } from "@storybook/react-vite";
import "../packages/design-system/styles.css";
const preview: Preview = {
  tags: ["autodocs"],
  parameters: { a11y: { test: "error" } },
  decorators: [
    (Story) => (
      <main className="av-root" style={{ maxWidth: 760, margin: "auto", padding: 16, fontFamily: "system-ui" }}>
        <Story />
      </main>
    ),
  ],
};
export default preview;
