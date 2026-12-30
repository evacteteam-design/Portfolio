import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    ".storybook/generated/**",
    "storybook-static/**",
    "test-results/**",
    "out/**",
    "build/**",
    "packages/design-system/dist/**",
    "next-env.d.ts",
  ]),
  {
    // The Pip scene mutates three.js objects and shared state inside useFrame, which is how
    // React Three Fiber is meant to be used and which the compiler immutability rule can't model.
    files: ["src/components/island/**/*.{ts,tsx}"],
    rules: { "react-hooks/immutability": "off" },
  },
]);

export default eslintConfig;
