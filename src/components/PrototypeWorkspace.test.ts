import assert from "node:assert/strict";
import { test, after, afterEach } from "node:test";
import { JSDOM } from "jsdom";
import { act, createElement } from "react";
import { workspaceExamples, workspaceWorkflow } from "@/lib/workspace-examples";
import { bookingPlan, laptopPlan } from "@/lib/sample-workflows";
import { sampleBrief } from "@/lib/sample-brief";
import { systemExamples } from "@/lib/system-guide";
import { workspaceFor } from "@/lib/prototype-workspace";

const { window } = new JSDOM("<body></body>", { pretendToBeVisual: true });
for (const key of ["window", "document", "navigator", "Element", "Node", "HTMLElement", "MutationObserver", "HTMLInputElement", "HTMLTextAreaElement"] as const) {
  Object.defineProperty(globalThis, key, { configurable: true, value: window[key] });
}
Object.assign(globalThis, { getComputedStyle: window.getComputedStyle.bind(window), requestAnimationFrame: window.requestAnimationFrame.bind(window),
  cancelAnimationFrame: window.cancelAnimationFrame.bind(window), IS_REACT_ACT_ENVIRONMENT: true });
window.HTMLElement.prototype.scrollIntoView = () => {};
const { createRoot } = await import("react-dom/client");
const { PrototypeWorkspace } = await import("./PrototypeWorkspace");
const { InteractiveScreens } = await import("./InteractiveScreens");
const { renderToStaticMarkup } = await import("react-dom/server");

let root: ReturnType<typeof createRoot> | undefined;
afterEach(async () => { await act(() => root?.unmount()); root = undefined; document.body.replaceChildren(); });
after(() => window.close());

async function start(layout: string, commit = () => true) {
  const data = workspaceFor(workspaceWorkflow(workspaceExamples.find(e => e.layout === layout)!).screens)!;
  root = createRoot(document.body.appendChild(document.createElement("div")));
  await act(() => root!.render(createElement(PrototypeWorkspace, { data, commit: apply => { if (commit()) apply(); } })));
}
function find(pattern: RegExp) {
  const button = Array.from(document.querySelectorAll("button")).find(el => pattern.test((el.getAttribute("aria-label") || el.textContent || "").trim()));
  assert.ok(button, String(pattern));
  return button;
}
const click = (pattern: RegExp) => act(async () => find(pattern).click());

async function simulate(value:string) {
  const select = [...document.querySelectorAll("select")].find(el => [...el.options].some(o=>o.value===value));
  assert.ok(select);
  await act(() => {
    select.value=value;
    select.dispatchEvent(new window.Event("change", {bubbles:true}));
  });
}

test("a lost response checks the original action once, keeping a tracker unchanged until confirmed", async () => {
  const screens = workspaceWorkflow(workspaceExamples.find(e => e.layout === "tracker")!).screens;
  root = createRoot(document.body.appendChild(document.createElement("div")));
  await act(() => root!.render(createElement(InteractiveScreens, {screens,platform:"Web SaaS",onUpdate(){}})));
  const percent = () => document.querySelector(".av-ring")?.getAttribute("aria-valuenow");
  await simulate("unknown");
  await click(/^Complete Prepare/);
  assert.ok(find(/^Complete Prepare/).closest("[hidden]"));
  await click(/^Check status/);
  assert.match(document.body.textContent!, /Still waiting for confirmation/);
  assert.equal(percent(),"50");
  await click(/^Check again/);
  assert.equal(percent(),"67");
  assert.equal(document.querySelectorAll("[aria-label^='Reopen Prepare']").length,1);
  assert.doesNotMatch(document.body.textContent!, /Check again/);
});

test("a non-booking action links to its matching diagram step before and during a timeout", async () => {
  const {system,wireframes} = systemExamples[1].plan;
  const screens = [{ ...wireframes[0], trace:{action:2,failure:3,timeout:4,result:5},blocks:[
    {type:"header" as const,label:"Send a request",annotation:"Preview a request."},
    {type:"hero" as const,label:"Documents",annotation:"One document selected."},
    {type:"cta" as const,label:"Submit documents",annotation:"Submit the request."},
  ]}];
  const visits:number[] = [];
  root = createRoot(document.body.appendChild(document.createElement("div")));
  await act(() => root!.render(createElement(InteractiveScreens, {screens,system,platform:"Web SaaS",onUpdate(){},showTransfer(i){visits.push(i!);}})));
  await click(/^See how this works/);
  await simulate("reject");
  await click(/^Submit documents/);
  await click(/^See how this works/);
  await simulate("timeout");
  await click(/^Submit documents/);
  await click(/^See how this works/);
  await click(/^Check status/);
  await click(/^See how this works/);
  assert.deepEqual(visits,[1,2,3,4]);
  assert.match(document.body.textContent!, /Request confirmed/);
});

test("design system coverage of rendered prototype controls in the nine initial examples", t => {
  const sets = [sampleBrief.wireframes, laptopPlan.wireframes, bookingPlan.wireframes,
    ...workspaceExamples.map(example => workspaceWorkflow(example).screens)];
  let total = 0;
  const custom: string[] = [];
  for (const screens of sets) {
    const surface = workspaceFor(screens);
    const html = renderToStaticMarkup(surface
      ? createElement(PrototypeWorkspace, { data: surface, commit: apply => apply() })
      : createElement(InteractiveScreens, { screens, platform: "Web SaaS", onUpdate() {} }));
    const div = document.createElement("div");
    div.innerHTML = html;
    // Count the product controls only. Planner's editing toolbar and design notes sit outside the product.
    const product = surface ? div : div.querySelector('[role="region"]');
    assert.ok(product, screens[0].screenName);
    const controls = product.querySelectorAll('input:not([type="hidden"]),textarea,select,button,summary,[role="progressbar"],figure');
    assert.ok(controls.length);
    for (const control of controls) {
      if (control.closest('[aria-hidden="true"],[hidden],.av-sr-only')) continue;
      total++;
      if (!control.closest('[class^="av-"],[class*=" av-"]')) custom.push(control.outerHTML.slice(0, 100));
    }
  }
  t.diagnostic((total - custom.length) + "/" + total + " control and chart instances across " + sets.length + " initial previews.");
  assert.deepEqual(custom, []);
});

test("a failed completion leaves the count unchanged and the next attempt succeeds", async () => {
  let attempts = 0;
  await start("tracker", () => ++attempts > 1);
  const percent = () => document.querySelector(".av-ring")?.getAttribute("aria-valuenow");
  await click(/^Complete Prepare/);
  assert.equal(percent(), "50");
  await click(/^Complete Prepare/);
  assert.equal(percent(), "67");
  await click(/^Edit Prepare/);
  assert.equal(document.querySelector<HTMLInputElement>('form input')?.value, "Prepare the sprint review");
  assert.equal(document.querySelector<HTMLInputElement>('input[type="range"]')?.value, "100");
  await click(/^Close task/);
  await click(/^Next 7 days/);
  assert.equal(document.querySelectorAll("figure tr").length, 7);
  assert.equal(percent(), "50");
});

test("out-of-stock items cannot be added and quantity changes recalculate checkout", async () => {
  await start("store");
  assert.equal(find(/^Add Paper wrap/).disabled, true);
  assert.equal(find(/Place demo order/).disabled, true);
  await click(/^Add Paper tape/);
  await click(/^Add one Paper tape/);
  assert.match(document.body.textContent!, /14\.50/);
  await click(/Place demo order/);
  assert.match(document.body.textContent!, /No payment was taken/);
  await click(/Start another order/);
  assert.equal(find(/Place demo order/).disabled, true);
});

test("a ticket draft belongs to its thread and a resolved ticket can reopen", async () => {
  await start("inbox");
  const field = () => document.querySelector("textarea")!;
  await act(() => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")!.set!.call(field(), "Check My orders.");
    field().dispatchEvent(new window.Event("input", { bubbles: true }));
  });
  assert.ok(find(/^Resolve$/).disabled);
  await click(/Duplicate charge/);
  assert.equal(field().value, "");
  await click(/Delivery address change/);
  assert.equal(field().value, "Check My orders.");
  await click(/Send reply/);
  await click(/^Resolve$/);
  await click(/^Reopen$/);
  assert.match(document.querySelector('[role="log"]')!.textContent!, /Check My orders/);
});

test("missing evidence allows follow-up only and a decision can be undone", async () => {
  await start("compare");
  await click(/^Weekend pickup/);
  assert.doesNotMatch(document.body.textContent!, /Mark reviewed/);
  await click(/Flag for follow-up/);
  assert.match(document.body.textContent!, /3 to review/);
  await click(/Undo decision/);
  assert.match(document.body.textContent!, /4 to review/);
});

test("filtering and sorting update the chart without disturbing the selected facility", async () => {
  await start("analytics");
  await click(/^West$/);
  const rows = () => [...document.querySelectorAll("figure tbody th")].map(c => c.textContent);
  assert.deepEqual(rows(), ["Sacramento", "Oakland", "Portland"]);
  await click(/^High to low$/);
  assert.deepEqual(rows(), ["Portland", "Oakland", "Sacramento"]);
  assert.match(document.querySelector("aside")!.textContent!, /afternoon pickup/);
  await click(/^Portland/);
  assert.match(document.querySelector("aside")!.textContent!, /morning sort/);
});

test("selecting a point changes the weekly evidence while keeping the series ordered", async () => {
  await start("trend");
  await click(/^May 25/);
  assert.match(document.querySelector("aside")!.textContent!, /256 of 400/);
  assert.equal(find(/^May 25/).getAttribute("aria-pressed"), "true");
  assert.equal(document.querySelector("figure tbody th")!.textContent, "May 4");
});
