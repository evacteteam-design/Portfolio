import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { getImageSize } from "next/dist/server/image-optimizer/get-image-size";
import { caseStudies, type StudyScreen } from "../content/caseStudies";
import { featuredProjects } from "../content/projects";
import { caseStudyImageSize } from "./case-study-images";

function studyScreens() {
  const screens: Pick<StudyScreen, "image" | "detail" | "zoomAt">[] = [];
  const includeRows = (image: string, rows?: StudyScreen["mobileDetail"]) => {
    for (const row of rows ?? []) {
      assert.ok(row.length, image);
      for (const detail of row) {
        assert.equal(detail[3], row[0][3], "Adjacent crops must have matching heights in " + image);
        screens.push({ image, detail });
      }
    }
  };
  for (const { preview } of featuredProjects) {
    for (const detail of [preview.context, ...preview.wide, ...preview.compact]) {
      screens.push({ image: preview.image, detail });
    }
  }
  for (const study of caseStudies) {
    screens.push({ image: study.heroScreenUrl, zoomAt: study.heroZoomAt });
    if (study.researchScreen) {
      screens.push(study.researchScreen);
      includeRows(study.researchScreen.image, study.researchScreen.mobileDetail);
    }
    for (const decision of study.decisions) {
      screens.push(decision);
      const row = decision.rowExample;
      if (row) {
        screens.push({ ...row.collapsed, detail: decision.detail });
        includeRows(row.collapsed.image, decision.mobileDetail);
      }
      includeRows(decision.image, row?.expandedDetail ?? decision.mobileDetail);
    }
    for (const pair of study.beforeAfter ?? []) {
      screens.push({ image: pair.beforeImage, detail: pair.beforeDetail });
      screens.push({ image: pair.afterImage, detail: pair.afterDetail });
      includeRows(pair.beforeImage, pair.beforeMobile);
      includeRows(pair.afterImage, pair.afterMobile);
    }
    for (const tab of study.tabs ?? []) {
      screens.push(tab);
      if (tab.sourceCheck) {
        for (const detail of Object.values(tab.sourceCheck)) screens.push({ image: tab.image, detail });
      }
    }
  }
  return screens;
}

test("every published Axiom screenshot appears in the portfolio", () => {
  const folder = "images/axiom-ci-case-study";
  const screens = new Set(studyScreens().map(screen => screen.image));
  for (const file of readdirSync(path.join(process.cwd(), "public", folder))) {
    assert.ok(screens.has(`/${folder}/${file}`), file);
  }
});

test("case study screenshots use their actual dimensions", async () => {
  const images = new Set(studyScreens().map(screen => screen.image));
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
  for (const { image, detail, zoomAt } of studyScreens()) {
    const size = caseStudyImageSize(image);
    const [left, top, width, height] = detail ?? [0, 0, size.width, size.height];
    assert.ok(left >= 0 && top >= 0 && width > 0 && height > 0, image);
    assert.ok(left + width <= size.width && top + height <= size.height, image);
    if (zoomAt) {
      assert.ok(zoomAt[0] >= left && zoomAt[0] <= left + width, image);
      assert.ok(zoomAt[1] >= top && zoomAt[1] <= top + height, image);
    }
  }
});
