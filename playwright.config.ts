import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3162";
export default defineConfig({
  testDir: "./tests/ui",
  timeout: 60000,
  workers: 1,
  expect: { timeout: 6000, toHaveScreenshot: { animations: "disabled", maxDiffPixelRatio: 0.002 } },
  use: { baseURL, channel: "chrome", locale: "en-US", reducedMotion: "reduce", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1366, height: 900 } } },
    { name: "mobile", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: "npm run dev -- --port 3162",
    url: baseURL + "/design-system",
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
