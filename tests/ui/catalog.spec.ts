import { expect, test } from "@playwright/test";
import registry from "../../src/lib/component-registry.json";

test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(4500);
  await page.goto("/design-system#catalog", {waitUntil:"domcontentloaded"});
  await page.addStyleTag({content: "nextjs-portal{display:none!important}"});
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByRole("button",{name:"Flights",exact:true})).toBeEnabled();
});

test("every registered demo stays inside its column", async ({page}, testInfo) => {
  const widths = testInfo.project.name === "mobile" ? [320,360,375,390,430,640,678,768] : [820,992,1024,1200,1280,1366,1440,1600,1920];
  const ids = Object.values(registry).map(r=>r.id).sort();
  for (const width of widths) {
    await page.setViewportSize({width,height:900});
    const cards = page.locator("article[data-component-name]");
    expect(await cards.evaluateAll(nodes=>nodes.map(n=>n.id).sort())).toEqual(ids);
    const overflow = await cards.evaluateAll(nodes=>nodes.filter(card=>{
      const bounds = card.getBoundingClientRect();
      return card.scrollWidth > card.clientWidth+1 || bounds.width < 1 ||
        [...card.querySelectorAll("input,button,select,textarea,table")].some(el=>{
          if(el.closest(".av-sr-only,.av-data-table__scroll,pre,[hidden]"))return false;
          const r = el.getBoundingClientRect();
          return r.width > 1 && (r.right > bounds.right + 1 || r.left < bounds.left - 1);
        });
    }).map(card=>card.id));
    expect.soft(overflow, "Width "+width).toEqual([]);
    expect.soft(await page.evaluate(()=>document.body.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test("calendar navigation, choice controls and data entry", async ({page})=>{
  const calendar = page.locator("#availability-calendar");
  const june = calendar.locator('[data-date="2027-06-10"]');
  await june.press("ArrowRight");
  const after = calendar.locator('[data-date="2027-06-12"]');
  await expect(after).toBeFocused();
  await after.press("Enter");
  await expect(after).toHaveAttribute("aria-pressed","true");
  await after.press("PageDown");
  await expect(calendar.getByText("July 2027")).toBeVisible();
  await expect(calendar.getByRole("button",{name:"Next month"})).toBeDisabled();
  await calendar.locator('[data-date="2027-07-02"]').press("PageUp");
  await expect(after).toBeFocused();
  await page.locator("#text-field input").fill("hello@example.com");
  await page.locator("#text-area textarea").fill("Confirm delivery");
  await page.locator("#time-picker input").first().fill("10:30");
  await page.locator("#date-field").getByRole("button",{name:/launch date/i}).click();
  await expect(page.getByRole("grid").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator("#select").getByRole("combobox").click();
  await page.getByRole("option",{name:/11.50/}).click();
  for(const id of ["combobox","multi-select"]) {
    const input = page.locator("#"+id).getByRole("combobox");
    await input.fill("Fig");
    await page.getByRole("option",{name:"Figma",exact:true}).click();
    await page.keyboard.press("Escape");
  }
  await page.locator("#radio-group").getByRole("radio",{name:/Yearly/}).check();
  await page.locator("#checkbox").getByRole("checkbox").uncheck();
  await page.getByText("Enable notifications",{exact:true}).click();
  await expect(page.locator("#switch").getByRole("switch")).not.toBeChecked();
  await page.locator("#date-range").getByRole("textbox",{name:"Start date"}).fill("06/10/2027");
  await page.locator("#date-range").getByRole("textbox",{name:"End date"}).fill("06/13/2027");
  await page.locator("#color-picker input[type=color]").fill("#009988");
  await expect(page.locator("#color-picker input[type=color]")).toHaveValue("#009988");
  await page.locator("#rich-text-editor [contenteditable=true]").fill("Final notes");
  await page.locator("#file-dropzone input[type=file]").setInputFiles({name:"example.png",mimeType:"image/png",buffer:Buffer.from("demo")});
  await page.locator("#range-slider").getByRole("slider").press("End");
  await page.locator("#search-field input").fill("Sea");
  await expect(page.locator("#search-field").getByRole("status")).toHaveText("Seattle");
  await page.locator("#quantity-stepper").getByRole("button",{name:/Add one/}).click();
  await expect(page.locator("#quantity-stepper output")).toHaveText("3");
  await page.locator("#segmented-control").getByRole("button",{name:"Month"}).click();
});

test("catalog feedback, menus, navigation and data",async ({page})=>{
  const click = (id:string,name:string)=>page.locator("#"+id).getByRole("button",{name,exact:true}).click({timeout:4000});
  await click("button","Try it out");
  await expect(page.locator("#button").getByRole("status").filter({hasText:"button pressed"})).toBeVisible();
  await click("icon-button","Bookmark");
  await expect(page.locator("#icon-button [aria-pressed=true]")).toBeVisible();
  await click("empty-state","Create project");
  await click("empty-state","Reset");
  await click("toast","Show notification");
  await expect(page.getByText("Invite sent",{exact:true})).toBeVisible();
  await click("modal","Open dialog");
  await page.getByRole("button",{name:"Preview invite",exact:true}).click();
  await expect(page.getByText(/No email was sent/)).toBeVisible();
  for (const [id, name] of [["drawer","Open details"],["popover","Visibility details"],["command-palette","Open commands"]]) {
    await click(id,name);
    await expect(page.getByRole("dialog").first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  await click("dropdown-menu","More actions");
  await page.getByText("Duplicate",{exact:true}).first().click();
  await expect(page.getByText("Selected Duplicate")).toBeVisible();
  await page.locator("#tabs").getByRole("tab",{name:"Activity"}).click();
  await expect(page.getByText("Recent team activity appears here.")).toBeVisible();
  await page.locator("#accordion summary").click();
  await page.locator("#tree-view").getByRole("treeitem",{name:"Research",exact:true}).click();
  await click("pagination","Go to next page");
  await expect(page.locator("#pagination").getByRole("spinbutton")).toHaveValue("3");
  await page.locator("#tooltip").getByRole("button",{name:"Hover or focus me"}).focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(page.locator(".av-tooltip__popup")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator("#action-row").getByRole("button",{name:/Austin/}).click();
  await page.locator("#line-chart summary").click();
  await page.locator("#data-table").getByRole("searchbox").fill("missing team member");
  await page.locator("#data-table").getByRole("searchbox").clear();
});
