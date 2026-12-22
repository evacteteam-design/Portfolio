// Test-only loader for the same TypeScript aliases and extensionless imports used by Next.
// Requires Node 22.15+ with module.registerHooks. Does not run in production.
import { registerHooks, createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
const ts = createRequire(import.meta.url)("typescript");
registerHooks({
  resolve(s, ctx, next) {
    if (s.startsWith("@/")) s = pathToFileURL("src/" + s.slice(2)).href;
    if (ctx.parentURL && /^(file:|\.)/.test(s)) {
      for (const ext of [".ts", ".tsx", ".js"]) {
        const url = new URL(s + ext, ctx.parentURL);
        if (existsSync(url)) return { url: url.href, shortCircuit: true };
      }
    }
    if (s === "next/server" || s === "next/script" || s === "next/dist/server/image-optimizer/get-image-size") s += ".js";
    if (ctx.parentURL?.includes("/packages/design-system/src/") && s.startsWith(".") && s.endsWith(".js")) {
      for (const ext of [".tsx", ".ts"]) {
        let url = new URL(s.slice(0, -3) + ext, ctx.parentURL);
        if (existsSync(url)) return { url: url.href, shortCircuit: true };
      }
    }
    return next(s, ctx);
  },
  load(url, ctx, next) {
    // Component tests run without Next's CSS module transform.
    if (url.endsWith(".module.css"))
      return { shortCircuit: true, format: "module", source: "export default {}" };
    if (/\.tsx?$/.test(url))
      return {
        format: "module",
        shortCircuit: true,
        source: ts.transpileModule(readFileSync(new URL(url), "utf8"), {
          compilerOptions: {
            module: ts.ModuleKind.ESNext,
            jsx: ts.JsxEmit.ReactJSX,
            target: ts.ScriptTarget.ES2022,
          },
        }).outputText,
      };
    return next(url, ctx);
  },
});
