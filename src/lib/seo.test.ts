import assert from "node:assert/strict";
import { describe, it } from "node:test";
import nextConfig from "../../next.config";
import { caseStudies } from "../content/caseStudies";
import sitemap from "../app/sitemap";
import { createPageMetadata, SITE_DESCRIPTION, SITE_URL } from "./seo";

describe("search metadata", () => {
  it("keeps the homepage description within 160 characters", () => {
    assert.ok(SITE_DESCRIPTION.length <= 160);
  });

  it("gives each case study its own canonical and matching social metadata", () => {
    for (const study of caseStudies) {
      const title = `${study.title} - UX Case Study`;
      const metadata = createPageMetadata({
        title,
        description: study.seoDescription,
        path: `/work/${study.slug}`,
      });
      const url = `${SITE_URL}/work/${study.slug}`;
      assert.equal(metadata.alternates?.canonical, url);
      assert.equal(metadata.openGraph?.url, url);
      assert.equal(metadata.openGraph?.title, `${title} | Akhil Vanga`);
      assert.equal(metadata.twitter?.description, study.seoDescription);
      assert.ok(study.seoDescription.length <= 160);
    }
  });

  it("includes every published case study without duplicates or invented modification dates", () => {
    const entries = sitemap();
    assert.equal(entries.length, new Set(entries.map(({ url }) => url)).size);
    for (const study of caseStudies) {
      assert.ok(entries.some(({ url }) => url === `${SITE_URL}/work/${study.slug}`));
    }
    assert.ok(entries.every((entry) => !entry.lastModified));
  });

  it("publishes one Drift URL and redirects earlier island links to it", async () => {
    const urls = sitemap().map(({ url }) => url);
    const redirects = await nextConfig.redirects!();
    assert.ok(urls.includes(`${SITE_URL}/drift`));
    for (const source of ["/pip", "/drift/coast", "/drift/arrival"]) {
      assert.ok(!urls.includes(SITE_URL + source));
      assert.ok(redirects.some(rule =>
        rule.source === source && rule.destination === "/drift" && rule.permanent
      ), source);
    }
  });
});
