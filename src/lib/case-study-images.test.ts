import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { getImageSize } from "next/dist/server/image-optimizer/get-image-size";
import { caseStudies } from "../content/caseStudies";
import { caseStudyImageSize } from "./case-study-images";

test("case study screenshots use their actual dimensions", async () => {
  const images = new Set([
    "/images/trips tab.png",
    "/images/category summary.png",
    ...caseStudies.flatMap((study) => [
      study.heroScreenUrl,
      ...study.decisions.flatMap((decision) => decision.image ? [decision.image] : []),
      ...(study.tabs?.map((tab) => tab.image) ?? []),
      ...(study.beforeAfter?.flatMap((pair) => [pair.beforeImage, pair.afterImage]) ?? []),
    ]),
  ]);

  for (const src of images) {
    const data = readFileSync(path.join(process.cwd(), "public", ...src.split("/").filter(Boolean)));
    assert.deepEqual(caseStudyImageSize(src), await getImageSize(data), src);
  }
});

test("both states of an expanding row use the same screen dimensions", () => {
  for (const study of caseStudies) {
    for (const { image, rowExample } of study.decisions) {
      if (!rowExample) continue;
      assert.deepEqual(caseStudyImageSize(rowExample.collapsed.image), caseStudyImageSize(image));
    }
  }
});

test("each case study detail stays inside its full-size screenshot", () => {
  for (const { decisions } of caseStudies) {
    for (const { image, detail, zoomAt } of decisions) {
      if (!detail) continue;
      const [left, top, width, height] = detail;
      const size = caseStudyImageSize(image);
      assert.ok(left >= 0 && top >= 0 && width > 0 && height > 0, image);
      assert.ok(left + width <= size.width && top + height <= size.height, image);
      if (zoomAt) {
        assert.ok(zoomAt[0] >= left && zoomAt[0] <= left + width, image);
        assert.ok(zoomAt[1] >= top && zoomAt[1] <= top + height, image);
      }
    }
  }
});
