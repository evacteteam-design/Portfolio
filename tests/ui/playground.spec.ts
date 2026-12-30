import { expect, test, type Locator, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const cases = ["Flights", "Invoice review", "Appointments", "Team workload", "Access"];
const button = (area: Locator, name: string) => area.getByRole("button", { name, exact: true });
async function pick(page: Page, label: string, value: string) {
  const input = page.locator("#screen-preview").getByRole("combobox", { name: label });
  await input.fill(value);
  await expect(page.getByRole("listbox", { name: label, exact: true })).toBeVisible();
  await page.getByRole("option", { name: value, exact: true }).click();
  await input.press("Tab");
}

test.beforeEach(async ({ page }) => {
  // Never spend a visitor's generation quota in a browser test.
  await page.route("**/api/generate-ux", (route) => route.abort());
  await page.goto("/design-system#playground", { waitUntil: "domcontentloaded" });
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("#playground")).toBeVisible();
});

for (const [i, name] of cases.entries())
  test(name + " example", async ({ page }) => {
    const root = page.locator("#playground"),
      preview = page.locator("#screen-preview");
    await button(root, name).click();
    await expect(preview.getByText(name + " example", { exact: false })).toBeVisible();
    // Isolate the component snapshot from the fixed site navigation.
    const viewport = page.viewportSize()!;
    await page.setViewportSize({ ...viewport, height: Math.max(1250, viewport.height) });
    await expect(preview).toHaveScreenshot("sample-" + i + ".png", {
      stylePath: "tests/ui/preview-only.css",
    });
    await page.setViewportSize(viewport);
    const scan = await new AxeBuilder({ page })
      .include("#playground")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    console.log(
      name,
      scan.passes.length,
      "passed",
      JSON.stringify(scan.incomplete.map((rule) => [rule.id, rule.nodes[0]?.html.slice(0, 85)])),
    );
    expect.soft(scan.violations.map((r) => [r.id, r.nodes[0]?.html])).toEqual([]);
    if (i === 0) {
      await expect(button(preview,"Previous month")).toBeDisabled();
      await button(preview, "Add one passenger").click();
      await button(preview, "Fly on Jun 12 and save $144").click();
      await expect(preview.getByText("$192 total")).toBeVisible();
      await button(preview, "5 days").click();
      await expect(button(preview,"Jun 12 $96")).toHaveAttribute("aria-pressed","true");
      await button(preview,"Later dates").click();
      await expect(preview.getByText("$192 total")).toBeVisible();
      await button(preview, "Month").click();
      await button(preview,"Next month").click();
      await expect(preview.getByText("July 2027")).toBeVisible();
      await preview.locator('[data-date="2027-07-08"]').click();
      await button(preview, "Review flight").click();
      await expect(preview.getByText("Jul 8, 2027")).toBeVisible();
      await button(preview,"Edit trip").click();
      await expect(preview.getByText("July 2027")).toBeVisible();
    } else if (i === 1) {
      await expect(preview.getByText("$80 over contract")).toBeVisible();
      await preview.getByRole("radio", { name: "Approve" }).check();
      await expect(button(preview,"Save review")).toBeDisabled();
      const confirm = preview.getByRole("checkbox");
      await confirm.check();
      await preview.getByRole("textbox").fill("Approved freight adjustment.");
      await expect(confirm).not.toBeChecked();
      await confirm.check();
      await button(preview, "Save review").click();
      await expect(preview.getByText("Approved freight adjustment.")).toBeVisible();
      await button(preview,"Edit review").click();
    } else if (i === 2) {
      const selectedDay = preview.locator('[data-date="2027-06-10"]');
      await expect(selectedDay).toHaveAccessibleName(/3 open times/);
      await expect(selectedDay).toHaveAccessibleDescription(/June 10, 2027/);
      await button(preview,"9:00 AM").click();
      await preview.getByRole("radio", { name: "Video" }).check();
      await expect(button(preview,"Review booking")).toBeDisabled();
      await button(preview,"Next month").click();
      await expect(preview.locator('[data-date="2027-07-04"]')).toBeDisabled();
      await preview.locator('[data-date="2027-07-06"]').click();
      await button(preview,"10:30 AM").click();
      await button(preview,"Review booking").click();
      await expect(preview.getByText("10:30 AM Pacific")).toBeVisible();
      await button(preview,"Edit booking").click();
    } else if (i === 3) {
      await button(preview, "Wed · 9").click();
      await preview.getByRole("combobox").click();
      await page.getByRole("option",{name:/Sam/}).click();
      await button(preview,"Add one ticket").click();
      await button(preview,"Add one ticket").click();
      await expect(button(preview,"Add one ticket")).toBeDisabled();
      await button(preview,"Assign 3 tickets").click();
      await expect(preview.getByText(/6 still unassigned/)).toBeVisible();
      await button(preview,"Edit assignment").click();
    } else {
      await preview.getByRole("checkbox").check();
      await preview.getByRole("radio", { name: "Editor" }).check();
      await expect(button(preview,"Grant access")).toBeDisabled();
      await preview.getByRole("combobox").click();
      await page.getByRole("option",{name:/Jordan Lee/}).click();
      await expect(preview.getByRole("checkbox")).not.toBeChecked();
      await preview.getByRole("checkbox").check();
      await button(preview,"Grant access").click();
      await expect(preview.getByText("Access approved")).toBeVisible();
      await button(preview,"Edit decision").click();
      await button(preview,"Decline").click();
      await expect(preview.getByText("None")).toBeVisible();
    }
    await button(preview, "Decisions").click();
    const links = await preview
      .locator("a")
      .evaluateAll((nodes) => nodes.map((a) => Boolean(document.querySelector(a.getAttribute("href")!))));
    expect(links.length).toBeGreaterThan(1);
    expect(links.every(Boolean)).toBe(true);
    await button(preview, "Code").click();
    await expect(preview.locator("code")).toContainText("@akhil-vanga/design-system");
    await button(preview, "Preview").click();
    await expect(preview.locator("h3")).toBeVisible();
    await button(preview, "Reset preview").click();
    if (!i) await expect(preview.getByText("$168 total")).toBeVisible();
    await button(preview, "Checks").click();
    await button(preview, "Run accessibility check").click();
    await expect(preview.getByText(/rules passed, 0 failed/)).toBeVisible({ timeout: 12000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

test("generated controls adapt to the available width and number of choices", async ({ page }) => {
  const root = page.locator("#playground");
  const preview = page.locator("#screen-preview");
  const choices = ["Product", "Engineering", "Design", "Operations", "Finance", "Marketing"];
  let size = 3;
  await page.route("**/api/generate-ux", route => route.fulfill({ json: { view: {
    title: "Assign a team", action: "Review assignment", caption: "", data: [], display: "none",
    fields: [{ label: "Team", kind: "one", required: true, options: choices.slice(0, size) }]
  } } }));
  await root.getByLabel("Describe a screen").fill("Assign this request to a team.");
  await button(root, "Generate with AI").click();
  const radios = preview.getByRole("radio");
  await expect(radios).toHaveCount(3);
  for (const width of [320, 390, 678, 1366]) {
    await page.setViewportSize({ width, height: 900 });
    const rows = await radios.evaluateAll(inputs => inputs.map(input => {
      const label = input.closest("label")!;
      return [label.offsetTop, label.offsetHeight, label.scrollWidth <= label.clientWidth];
    }));
    expect([1, 3]).toContain(new Set(rows.map(row => row[0])).size);
    expect(rows.every(row => row[2] && Number(row[1]) >= 44)).toBe(true);
  }
  await radios.first().press("ArrowRight");
  await expect(radios.nth(1)).toBeChecked();
  size = 4;
  await button(root, "Generate with AI").click();
  await preview.getByRole("combobox", { name: "Team" }).click();
  await page.getByRole("option", { name: "Operations", exact: true }).click();
  size = 6;
  await button(root, "Generate with AI").click();
  await expect(preview.locator('input[role="combobox"]')).toBeVisible();
  await pick(page, "Team", "Marketing");
  await button(preview, "Review assignment").click();
  await expect(preview.getByText("Marketing", { exact: true })).toBeVisible();
});

test("custom screen and recovery with simulated provider responses", async ({ page }) => {
  const root = page.locator("#playground"),
    output = page.locator("#screen-preview");
  const idea = "Open a repair ticket for a broken printer. Collect location and urgency.";
  const view = {
    title: "Report a broken printer",
    action: "Review ticket",
    display: "none",
    data: [],
    caption: "",
    fields: [
      { label: "Location", kind: "text", required: true, options: [] },
      { label: "Urgency", kind: "one", required: true, options: ["Low", "High"] },
    ],
  };
  let requests = 0;
  await page.route("**/api/generate-ux", (route) => {
    expect(route.request().postDataJSON()).toMatchObject({ idea, playground: true });
    return ++requests === 1 ? route.fulfill({ json: { view } }) : route.fulfill({ status: 429, json: {} });
  });
  await root.getByLabel("Describe a screen").fill(idea);
  await button(root, "Generate with AI").click();
  await expect(output.getByText(view.title)).toBeVisible();
  await output.getByLabel("Location").fill("Reception");
  await output.getByRole("radio", { name: "High" }).check();
  await button(output, view.action).click();
  await expect(output.getByText("Reception")).toBeVisible();
  await button(root, "Generate with AI").click();
  await expect(root.getByRole("alert")).toContainText("daily limit");
  await expect(output.getByText("Reception")).toBeVisible();
  expect(requests).toBe(2);
});

test("narrow phone layout, keyboard and catalog links", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const root = page.locator("#playground");
  for (const name of cases) {
    await button(root, name).click();
    for (const panel of ["Preview", "Decisions", "Code"]) {
      await button(root, panel).press("Enter");
      expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(320);
    }
  }
  await button(root, "Decisions").click();
  await root.getByRole("link", { name: "RadioGroup", exact: true }).click();
  await expect(page.locator(":target")).toBeInViewport();
});
