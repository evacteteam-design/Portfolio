import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { FURNITURE } from "./house/house-layout";
import { ZODIAC } from "./skills/sky";
import { CURSOR, FURNITURE_NAMES, ZODIAC_NAMES, allAssetUrls } from "./assets";

const publicFile = (url: string) => join(process.cwd(), "public", url);

test("every asset the island loads exists on disk", () => {
  for (const url of allAssetUrls()) assert.ok(existsSync(publicFile(url)), `${url} is missing`);
});

test("each cursor has an outline reaching 3:1 even against the hardest intermediate luminance", () => {
  for (const url of Object.values(CURSOR)) {
    const strokes = [...readFileSync(publicFile(url), "utf8").matchAll(/stroke="#([\da-f]{2})([\da-f]{2})([\da-f]{2})"/gi)];
    const luminances = strokes.map(([, r, g, b]) => [r, g, b].reduce((sum, hex, i) => {
      const channel = parseInt(hex, 16) / 255;
      const linear = channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
      return sum + linear * [.2126, .7152, .0722][i];
    }, 0));
    // At the worst background the two contrast ratios are equal, and their product is the edge ratio.
    const edgeRatio = (Math.max(...luminances) + .05) / (Math.min(...luminances) + .05);
    assert.ok(luminances.length >= 2 && Math.sqrt(edgeRatio) >= 3, url);
  }
});

test("nothing in public/island is unused", () => {
  const used = new Set(allAssetUrls().map(publicFile));
  const walk = (dir: string): string[] => readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
  for (const file of walk(join(process.cwd(), "public", "island"))) assert.ok(used.has(file), `${file} is not referenced by assets.ts`);
});

test("the furniture layout and the zodiac list match the asset lists", () => {
  for (const name of Object.keys(FURNITURE)) assert.ok((FURNITURE_NAMES as readonly string[]).includes(name), `${name} has no model listed`);
  assert.deepEqual([...ZODIAC], [...ZODIAC_NAMES]);
});
