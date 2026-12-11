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
