import { defineConfig } from "vite";

// Only Storybook uses Vite. Never bundle the portfolio's unrelated public assets.
export default defineConfig({ publicDir: false, envDir: false, css: { postcss: { plugins: [] } } });
