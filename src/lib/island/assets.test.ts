import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { getImageSize } from "next/dist/server/image-optimizer/get-image-size";
import { landscape, portrait } from "./arrival/frame";
import { ZODIAC } from "./skills/sky";
import { ARRIVAL_ART, SAIL_ART, ZODIAC_NAMES, allAssetUrls } from "./assets";

const publicFile = (url: string) => join(process.cwd(), "public", url);

test("every asset the island loads exists on disk", () => {
  for (const url of allAssetUrls()) assert.ok(existsSync(publicFile(url)), `${url} is missing`);
});

test("the island paintings fit the camera and path coordinates", async () => {
  for (const url of [ARRIVAL_ART.haven, ARRIVAL_ART.runway, ARRIVAL_ART.studio, ARRIVAL_ART.workbench,
    ARRIVAL_ART.stargazer, SAIL_ART.sea, landscape.src, portrait.src]) {
    const [width, height] = url === portrait.src ? portrait.size : landscape.size;
    assert.deepEqual(await getImageSize(readFileSync(publicFile(url))), { width, height }, url);
  }
});

test("the docked boat and sailing sprites have transparent backgrounds", async () => {
  for (const url of [ARRIVAL_ART.boat, SAIL_ART.mariner, SAIL_ART.reef, SAIL_ART.wraith, SAIL_ART.mantle]) {
    const data = readFileSync(publicFile(url));
    // The WebP extended header stores the alpha flag in bit 4 of its first payload byte.
    assert.equal(data.toString("ascii", 8, 16), "WEBPVP8X", url);
    assert.ok(data[20] & 0x10, url);
    const { width, height } = await getImageSize(data);
    assert.ok(width && height && width >= 1024 && height >= 1024, url);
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

test("the telescope has an illustration for each zodiac sign", () => {
  assert.deepEqual([...ZODIAC], [...ZODIAC_NAMES]);
});
