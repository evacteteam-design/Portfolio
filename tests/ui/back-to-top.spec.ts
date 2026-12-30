import { expect, test } from "@playwright/test";

for (const path of ["/", "/design-system", "/planner", "/work/ccs-trade-center", "/work/axiom-ci"]) {
  test("back to top on " + path, async ({ page }) => {
    await page.goto(path, { waitUntil: "domcontentloaded" });
    const button = page.getByRole("button", { name: "Back to top" });
    await expect(button).toBeAttached();
    await page.evaluate(() => document.fonts.ready);
    await expect(button).toHaveCSS("position", "absolute");
    for (const fraction of [0, .5, 1]) {
      const scroll = await page.evaluate(fraction => {
        const max = document.documentElement.scrollHeight - innerHeight;
        const threshold = Math.min(innerHeight / 3, 300);
        const y = Math.min(max, fraction ? Math.round(max * fraction) : Math.ceil(threshold) + 5);
        window.scrollTo({ top: y, behavior: "instant" });
        return { y, threshold };
      }, fraction);
      if (scroll.y >= scroll.threshold) await expect(button).toHaveCSS("position", "fixed");
      if (scroll.y >= scroll.threshold || fraction === 1) await expect(button).toBeInViewport({ ratio: .99 });
      if (fraction === .5 && scroll.y >= scroll.threshold) {
        await button.click();
        await expect(page.locator("#main-content")).toBeFocused();
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
        await expect(button).toHaveCSS("position", "absolute");
      }
    }
    await button.press("Enter");
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });
}

test("return from a catalog deep link with smooth scrolling", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 678, height: 2427 });
  await page.goto("/design-system#combobox", { waitUntil: "domcontentloaded" });
  const button = page.getByRole("button", { name: "Back to top" });
  await expect(page.locator("#combobox")).toBeInViewport();
  await expect(button).toBeInViewport();
  await button.click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(button).not.toBeInViewport();
});
