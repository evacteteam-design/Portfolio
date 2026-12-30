import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  framework: "@storybook/react-vite",
  staticDirs: [],
  stories: ["./generated/*.stories.tsx", "../stories/*.stories.tsx"],
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y", "@storybook/addon-vitest", "@storybook/addon-mcp"],
  typescript: { reactDocgen: "react-docgen-typescript" },
};
export default config;
