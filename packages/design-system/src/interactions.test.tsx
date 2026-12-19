import assert from "node:assert/strict";
import { after, afterEach, describe, it } from "node:test";
import { JSDOM } from "jsdom";
import { act, useState } from "react";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { pretendToBeVisual: true });
Object.defineProperties(globalThis, {
  window: { configurable: true, value: dom.window },
  document: { configurable: true, value: dom.window.document },
  navigator: { configurable: true, value: dom.window.navigator },
  Node: { configurable: true, value: dom.window.Node },
  NodeFilter: { configurable: true, value: dom.window.NodeFilter },
  Element: { configurable: true, value: dom.window.Element },
  HTMLElement: { configurable: true, value: dom.window.HTMLElement },
  MutationObserver: { configurable: true, value: dom.window.MutationObserver },
  getComputedStyle: { configurable: true, value: dom.window.getComputedStyle.bind(dom.window) },
  requestAnimationFrame: { configurable: true, value: dom.window.requestAnimationFrame.bind(dom.window) },
  cancelAnimationFrame: { configurable: true, value: dom.window.cancelAnimationFrame.bind(dom.window) },
  IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true },
});

const { createRoot } = await import("react-dom/client");
const { Button, DataTable, FileDropzone, Tabs, TextArea, TextField, Tooltip } = await import("./components.js");
const { SelectField } = await import("./select.js");
const { Drawer, Popover } = await import("./overlays.js");
const { ComboboxField, MultiSelectField } = await import("./combobox.js");
const { DateRangeField } = await import("./date-range-field.js");
const { TreeView } = await import("./tree-view.js");
const { CommandPalette } = await import("./command-palette.js");
const { BarChart } = await import("./bar-chart.js");
const { ColorField } = await import("./pickers.js");
const { TimeField } = await import("./time-field.js");
const { RichTextEditor } = await import("./rich-text-editor.js");
let unmount: (() => void) | undefined;

afterEach(async () => {
  if (unmount) await act(() => unmount?.());
  unmount = undefined;
  document.body.replaceChildren();
});

describe("Data table", () => {
  it("applies multiple sort priorities and clears sorts and filters independently", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    unmount = () => root.unmount();
    await act(() => root.render(<DataTable
      caption="Members"
      columns={[
        { key: "id", header: "ID" },
        { key: "role", header: "Role", filterOptions: [{ label: "A", value: "A" }] },
        { key: "score", header: "Score" },
      ]}
      rows={[
        { id: 1, role: "B", score: 1 },
        { id: 2, role: "A", score: 1 },
        { id: 3, role: "A", score: 3 },
        { id: 4, role: "B", score: 3 },
      ]}
      columnsToggleable={false}
    />));
    const headers = () => [...container.querySelectorAll("th")];
    const ids = () => [...container.querySelectorAll("tbody tr")].map((row) => row.querySelector("td")?.textContent);
    const roleSort = headers()[1].querySelector("button");
    const scoreSort = headers()[2].querySelector("button");
    assert.ok(roleSort && scoreSort);
    await act(() => roleSort.click());
    await act(() => scoreSort.click());
    await act(() => scoreSort.click());
    assert.deepEqual(ids(), ["3", "2", "4", "1"]);
    assert.equal(headers()[1].getAttribute("aria-sort"), "ascending");
    assert.equal(headers()[2].getAttribute("aria-sort"), null);
    assert.match(scoreSort.getAttribute("aria-label") ?? "", /currently descending, priority 2 of 2/);
    assert.equal(headers()[1].querySelector(".av-table__sort-priority")?.textContent, "1");
    assert.equal(headers()[2].querySelector(".av-table__sort-priority")?.textContent, "2");
    const select = container.querySelector<HTMLSelectElement>(".av-data-table__inline-filter select");
    assert.ok(select);
    await act(() => {
      select.value = "A";
      select.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
    });
    assert.deepEqual(ids(), ["3", "2"]);
    const clearSorts = container.querySelector<HTMLButtonElement>(".av-data-table__clear-sorts");
    assert.ok(clearSorts);
    await act(() => clearSorts.click());
    assert.deepEqual(ids(), ["2", "3"]);
    assert.equal(select.value, "A");
    await act(() => roleSort.click());
    const clearFilters = container.querySelector<HTMLButtonElement>(".av-data-table__clear-filters");
    assert.ok(clearFilters);
    await act(() => clearFilters.click());
    assert.deepEqual(ids(), ["2", "3", "1", "4"]);
    assert.equal(headers()[1].getAttribute("aria-sort"), "ascending");
  });

  it("keeps overflow filters available and active when panels are toggled", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    unmount = () => root.unmount();
    await act(() => root.render(<DataTable
      caption="Members"
      columns={[
        { key: "id", header: "ID" },
        { key: "role", header: "Role", filterOptions: [{ label: "Designer", value: "Designer" }] },
        { key: "status", header: "Status", filterOptions: [{ label: "Active", value: "Active" }] },
        { key: "region", header: "Region", filterOptions: [{ label: "Remote", value: "Remote" }] },
        { key: "stage", header: "Stage", filterOptions: [{ label: "Ready", value: "Ready" }] },
      ]}
      rows={[
        { id: 1, role: "Designer", status: "Active", region: "Remote", stage: "Ready" },
        { id: 2, role: "Designer", status: "Invited", region: "Remote", stage: "Ready" },
      ]}
    />));
    const filters = container.querySelector<HTMLButtonElement>(".av-data-table__filters-toggle");
    const chooser = container.querySelector<HTMLButtonElement>(".av-data-table__columns-toggle");
    assert.ok(filters && chooser);
    assert.equal(container.querySelectorAll(".av-data-table__inline-filter").length, 2);
    assert.equal(filters.querySelector(".av-data-table__filters-more")?.textContent, "+2");
    await act(() => filters.click());
    assert.equal(document.querySelectorAll(".av-data-table__filters-panel .av-field").length, 4);
    const select = document.querySelector<HTMLSelectElement>(".av-data-table__filters-panel .av-field:nth-of-type(2) select");
    assert.ok(select);
    await act(() => {
      select.value = "Active";
      select.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
    });
    assert.match(filters.getAttribute("aria-label") ?? "", /1 active/);
    assert.equal(container.querySelectorAll("tbody tr").length, 1);
    await act(() => chooser.click());
    assert.equal(filters.getAttribute("aria-expanded"), "false");
    assert.equal(chooser.getAttribute("aria-expanded"), "true");
    await act(() => filters.click());
    assert.equal(chooser.getAttribute("aria-expanded"), "false");
    assert.equal(document.querySelector<HTMLSelectElement>(".av-data-table__filters-panel .av-field:nth-of-type(2) select")?.value, "Active");
    const reset = document.querySelector<HTMLButtonElement>(".av-data-table__filters-reset");
    assert.ok(reset);
    await act(() => reset.click());
    assert.equal(container.querySelectorAll("tbody tr").length, 2);
    assert.equal(filters.getAttribute("aria-label"), "Filters");
  });

  it("keeps compact styling on the correct columns through sorting and visibility changes", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    unmount = () => root.unmount();
    await act(() => root.render(<DataTable
      caption="Members"
      columns={[
        { key: "id", header: "ID", compact: true, align: "center" },
        { key: "name", header: "Name" },
        { key: "count", header: "Count", compact: true, sortable: false },
      ]}
      rows={[{ id: 100, name: "First", count: 3 }, { id: 2, name: "Second", count: 100 }]}
    />));

    const headers = () => [...container.querySelectorAll("th")];
    const firstRow = () => [...container.querySelectorAll("tbody tr:first-child td")];
    assert.equal(headers()[0].getAttribute("data-align"), "center");
    assert.equal(firstRow()[0].getAttribute("data-align"), "center");
    assert.deepEqual(headers().map((cell) => cell.classList.contains("av-table__cell--compact")), [true, false, true]);
    assert.deepEqual(firstRow().map((cell) => cell.classList.contains("av-table__cell--compact")), [true, false, true]);
    const sort = headers()[0].querySelector("button");
    assert.ok(sort);
    assert.equal(sort.getAttribute("aria-label"), "Sort ID ascending");
    await act(() => sort.click());
    assert.equal(headers()[0].getAttribute("aria-sort"), "ascending");
    assert.match(sort.getAttribute("aria-label") ?? "", /^Sort ID descending; currently ascending/);
    assert.equal(firstRow()[0].textContent, "2");
    assert.equal(firstRow()[2].textContent, "100");
    await act(() => sort.click());
    assert.equal(headers()[0].getAttribute("aria-sort"), "descending");
    assert.match(sort.getAttribute("aria-label") ?? "", /^Sort ID ascending; currently descending/);
    assert.equal(firstRow()[0].textContent, "100");
    await act(() => sort.click());

    const chooser = container.querySelector<HTMLButtonElement>(".av-data-table__columns-toggle");
    assert.ok(chooser);
    await act(() => chooser.click());
    const idCheckbox = container.querySelector<HTMLInputElement>(".av-data-table__column-option input");
    assert.ok(idCheckbox);
    await act(() => idCheckbox.click());
    assert.deepEqual(headers().map((cell) => cell.classList.contains("av-table__cell--compact")), [false, true]);
    assert.deepEqual(firstRow().map((cell) => cell.classList.contains("av-table__cell--compact")), [false, true]);
    assert.equal(headers()[0].hasAttribute("data-align"), false);
    assert.equal(firstRow()[0].hasAttribute("data-align"), false);
    await act(() => idCheckbox.click());
    assert.deepEqual(headers().map((cell) => cell.classList.contains("av-table__cell--compact")), [true, false, true]);
    assert.equal(headers()[0].getAttribute("aria-sort"), "ascending");
  });
});

describe("Overlay panels", () => {
  for (const [name, Component] of [["Popover", Popover], ["Drawer", Drawer]] as const) {
    it(`${name} opens, closes and returns focus`, async () => {
      const container = document.createElement("div");
      document.body.append(container);
      const root = createRoot(container);
      unmount = () => root.unmount();
      await act(() => root.render(<Component trigger={<Button>Open {name}</Button>} title={`${name} details`}>Details</Component>));
      const trigger = container.querySelector("button");
      assert.ok(trigger);
      await act(() => trigger.click());
      const panel = document.querySelector(`[role="dialog"]`);
      assert.ok(panel);
      assert.match(panel.textContent ?? "", /Details/);
      const close = panel.querySelector(`button[aria-label="Close ${name.toLowerCase()}"]`);
      assert.ok(close instanceof dom.window.HTMLButtonElement);
      await act(() => close.click());
      assert.equal(document.querySelector('[role="dialog"]'), null);
      assert.equal(document.activeElement, trigger);
    });
  }
});

describe("Searchable selection", () => {
  const options = [{ value: "design", label: "Design" }, { value: "research", label: "Research" }];

  it("submits a single selected value rather than its label", async () => {
    const container = document.createElement("form");
    document.body.append(container);
    const root = createRoot(container);
    unmount = () => root.unmount();
    await act(() => root.render(<ComboboxField label="Team" name="team" options={options} defaultValue="design" />));
    const input = container.querySelector<HTMLInputElement>('[role="combobox"]');
    assert.equal(input?.value, "Design");
    assert.equal(new dom.window.FormData(container).get("team"), "design");
    const trigger = container.querySelector<HTMLButtonElement>('[aria-label="Show Team options"]');
    assert.ok(trigger);
    await act(() => trigger.click());
    const research = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find((item) => item.textContent?.includes("Research"));
    assert.ok(research);
    await act(() => research.click());
    assert.equal(new dom.window.FormData(container).get("team"), "research");
    await act(() => container.reset());
    assert.equal(new dom.window.FormData(container).get("team"), "design");
  });

  it("removes a selected option and updates form data", async () => {
    const container = document.createElement("form");
    document.body.append(container);
    const root = createRoot(container);
    unmount = () => root.unmount();
    await act(() => root.render(<MultiSelectField label="Teams" name="team" options={options} defaultValue={["design", "research"]} />));
    assert.deepEqual(new dom.window.FormData(container).getAll("team"), ["design", "research"]);
    const remove = container.querySelector<HTMLButtonElement>('[aria-label="Remove Design"]');
    assert.ok(remove);
    await act(() => remove.click());
    assert.deepEqual(new dom.window.FormData(container).getAll("team"), ["research"]);
    await act(() => container.reset());
    assert.deepEqual(new dom.window.FormData(container).getAll("team"), ["design", "research"]);
  });

  it("requires a selection before submitting", async () => {
    const form = document.createElement("form");
    document.body.append(form);
    const root = createRoot(form);
    unmount = () => root.unmount();
    await act(() => root.render(<ComboboxField label="Team" name="team" options={options} required />));
    let valid = true;
    await act(() => { valid = form.checkValidity(); });
    assert.equal(valid, false);
  });
});

describe("Form controls", () => {
  it("submits time and color values and enforces time bounds", async () => {
    const form = document.createElement("form");
    document.body.append(form);
    const root = createRoot(form);
    unmount = () => root.unmount();
    await act(() => root.render(<>
      <TimeField label="Meeting" name="time" min="09:00" max="17:00" defaultValue="08:30" />
      <ColorField label="Accent" name="color" defaultValue="#0f64aa" />
    </>));
    let valid = true;
    await act(() => { valid = form.checkValidity(); });
    assert.equal(valid, false);
    assert.equal(new dom.window.FormData(form).get("time"), "08:30");
    assert.equal(new dom.window.FormData(form).get("color"), "#0f64aa");
  });

  it("opens a select outside a design-system root", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    unmount = () => root.unmount();
    await act(() => root.render(<SelectField label="Team"><option value="design">Design</option><option value="research">Research</option></SelectField>));
    const trigger = container.querySelector("button");
    assert.ok(trigger);
    await act(() => trigger.click());
    assert.match(document.querySelector('[role="listbox"]')?.textContent ?? "", /Research/);
  });

  it("positions a select inside its containing dialog without using its scroll offset", async () => {
    const dialog = document.createElement("dialog");
    dialog.open = true;
    document.body.append(dialog);
    const root = createRoot(dialog);
    unmount = () => root.unmount();
    await act(() => root.render(<SelectField label="Year"><option>2026</option><option>2027</option></SelectField>));
    const trigger = dialog.querySelector("button");
    assert.ok(trigger);
    await act(() => trigger.click());
    const positioner = dialog.querySelector<HTMLElement>(".av-select__positioner");
    assert.ok(positioner);
    assert.equal(positioner.style.position, "fixed");
    assert.match(positioner.textContent ?? "", /2027/);
  });

  it("keeps supplied descriptions alongside field hints and errors", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    unmount = () => root.unmount();
    await act(() => root.render(<>
      <span id="additional">Additional help</span>
      <TextField label="Name" hint="Name hint" aria-describedby="additional" />
      <TextArea label="Notes" error="Notes error" aria-describedby="additional" aria-invalid={false} />
      <SelectField label="Team" hint="Team hint" aria-describedby="additional"><option>Design</option></SelectField>
    </>));
    for (const [selector, description] of [["input", "Name hint"], ["textarea", "Notes error"], ["button", "Team hint"]]) {
      const field = container.querySelector(selector);
      assert.ok(field);
      const ids = field.getAttribute("aria-describedby")?.split(" ") ?? [];
      assert.equal(ids[0], "additional");
      assert.equal(document.getElementById(ids[1])?.textContent, description);
    }
    assert.equal(container.querySelector("textarea")?.getAttribute("aria-invalid"), "true");
  });

  it("accepts dropped files, rejects unsupported types and resets feedback", async () => {
    const form = document.createElement("form");
    document.body.append(form);
    const root = createRoot(form);
    unmount = () => root.unmount();
    let selected: string | null = null;
    await act(() => root.render(<FileDropzone accept="image/*,.pdf" onFilesSelected={(files) => { selected = files?.[0]?.name ?? null; }} />));
    const input = form.querySelector("input");
    const zone = form.querySelector("label");
    assert.ok(input && zone);
    Object.defineProperty(input, "files", { configurable: true, writable: true, value: [] });
    const drop = async (files: File[]) => {
      const event = new dom.window.Event("drop", { bubbles: true, cancelable: true });
      Object.defineProperty(event, "dataTransfer", { value: { files } });
      await act(() => zone.dispatchEvent(event));
      assert.equal(event.defaultPrevented, true);
    };
    await drop([new dom.window.File(["image"], "photo.png", { type: "image/png" })]);
    assert.equal(selected, "photo.png");
    assert.match(zone.textContent ?? "", /photo.png/);
    await drop([new dom.window.File(["text"], "notes.txt", { type: "text/plain" })]);
    assert.equal(selected, null);
    assert.match(zone.textContent ?? "", /unsupported file type/);
    await drop([new dom.window.File([], "one.pdf"), new dom.window.File([], "two.pdf")]);
    assert.match(zone.textContent ?? "", /Choose only one file/);
    await act(() => form.reset());
    assert.match(zone.textContent ?? "", /Choose files from your device/);
  });
});

describe("Time picker", () => {
  it("applies keyboard-selected time and preserves form reset", async () => {
    const form = document.createElement("form");
    document.body.append(form);
    const root = createRoot(form);
    unmount = () => root.unmount();
    const changes: string[] = [];
    await act(() => root.render(<TimeField label="Meeting" name="time" defaultValue="10:20" min="09:00" max="17:00" onChange={(event) => changes.push(event.currentTarget.value)} />));
    const trigger = form.querySelector<HTMLButtonElement>('[aria-label="Choose Meeting"]');
    assert.ok(trigger);
    await act(() => trigger.click());
    const hour = document.querySelector<HTMLElement>('[aria-label="Hour"] [aria-selected="true"]');
    const minute = document.querySelector<HTMLElement>('[aria-label="Minute"] [aria-selected="true"]');
    assert.ok(hour && minute);
    await act(() => hour.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })));
    await act(() => minute.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })));
    const apply = Array.from(document.querySelectorAll("button")).find((button) => button.textContent === "Apply time");
    assert.ok(apply);
    await act(() => apply.click());
    assert.equal(new dom.window.FormData(form).get("time"), "11:21");
    assert.deepEqual(changes, ["11:21"]);
    assert.equal(document.activeElement, trigger);
    await act(() => form.reset());
    assert.equal(new dom.window.FormData(form).get("time"), "10:20");
  });

  it("rejects malformed, out-of-range and step-mismatched times", async () => {
    const form = document.createElement("form");
    document.body.append(form);
    const root = createRoot(form);
    unmount = () => root.unmount();
    await act(() => root.render(<TimeField label="Meeting" name="time" min="09:00" max="17:00" step={900} required />));
    const input = form.querySelector<HTMLInputElement>("input");
    const setter = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value")?.set;
    assert.ok(input && setter);
    const type = async (value: string) => {
      await act(() => {
        setter.call(input, value);
        input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
      });
    };
    for (const value of ["25:00", "08:45", "09:10"]) {
      await type(value);
      assert.equal(input.validity.valid, false, value);
    }
    await type("09:15");
    assert.equal(input.validity.valid, true);
    assert.equal(new dom.window.FormData(form).get("time"), "09:15");
  });

  it("cancels a selection without changing the value", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    unmount = () => root.unmount();
    await act(() => root.render(<TimeField label="Meeting" defaultValue="10:20" />));
    await act(() => container.querySelector<HTMLButtonElement>('[aria-label="Choose Meeting"]')?.click());
    const option = document.querySelector<HTMLButtonElement>('[aria-label="Hour"] [data-value="11"]');
    assert.ok(option);
    await act(() => option.click());
    const cancel = Array.from(document.querySelectorAll("button")).find((button) => button.textContent === "Cancel");
    assert.ok(cancel);
    await act(() => cancel.click());
    assert.equal(container.querySelector<HTMLInputElement>("input")?.value, "10:20");
  });

  it("prevents applying an out-of-range selection", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    unmount = () => root.unmount();
    await act(() => root.render(<TimeField label="Meeting" defaultValue="10:20" min="09:00" max="17:00" />));
    await act(() => container.querySelector<HTMLButtonElement>('[aria-label="Choose Meeting"]')?.click());
    await act(() => document.querySelector<HTMLButtonElement>('[aria-label="Hour"] [data-value="8"]')?.click());
    const apply = Array.from(document.querySelectorAll("button")).find((button) => button.textContent === "Apply time");
    assert.ok(apply);
    assert.equal(apply.disabled, true);
    assert.ok(document.querySelector('[role="status"]')?.textContent);
    await act(() => document.querySelector<HTMLButtonElement>('[aria-label="Hour"] [data-value="9"]')?.click());
    assert.equal(apply.disabled, false);
  });

  it("updates a controlled value through its change handler", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    unmount = () => root.unmount();
    function ControlledTime() {
      const [value, setValue] = useState("10:20");
      return <TimeField label="Meeting" value={value} onChange={(event) => setValue(event.currentTarget.value)} />;
    }
    await act(() => root.render(<ControlledTime />));
    await act(() => container.querySelector<HTMLButtonElement>('[aria-label="Choose Meeting"]')?.click());
    await act(() => document.querySelector<HTMLButtonElement>('[aria-label="Hour"] [data-value="11"]')?.click());
    const apply = Array.from(document.querySelectorAll("button")).find((button) => button.textContent === "Apply time");
    assert.ok(apply);
    await act(() => apply.click());
    assert.equal(container.querySelector<HTMLInputElement>("input")?.value, "11:20");
  });
});

describe("Rich-text editor", () => {
  it("renders a labeled structured document and accepts controlled updates", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    unmount = () => root.unmount();
    const initial = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "First" }] }] };
    const next = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Updated" }] }] };
    await act(async () => root.render(<RichTextEditor label="Notes" value={initial} hint="Use formatting controls." />));
    const input = container.querySelector('[role="textbox"]');
    assert.ok(input);
    assert.match(input.textContent ?? "", /First/);
    assert.equal(document.getElementById(input.getAttribute("aria-labelledby") ?? "")?.textContent, "Notes");
    await act(async () => root.render(<RichTextEditor label="Notes" value={next} disabled />));
    assert.match(input.textContent ?? "", /Updated/);
    assert.equal(input.getAttribute("aria-disabled"), "true");
    assert.equal(container.querySelector<HTMLButtonElement>('[aria-label="Bold"]')?.disabled, true);
  });

  it("emits structured formatting changes", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    unmount = () => root.unmount();
    const changes: object[] = [];
    await act(async () => root.render(<RichTextEditor label="Notes" defaultValue={{ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Hello" }] }] }} onChange={(document) => changes.push(document)} />));
    const input = container.querySelector<HTMLElement>('[role="textbox"]');
    const bold = container.querySelector<HTMLButtonElement>('[aria-label="Bold"]');
    assert.ok(input && bold && input.firstChild);
    await act(() => {
      input.focus();
      const range = document.createRange();
      range.selectNodeContents(input.firstChild!);
      const selection = dom.window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      document.dispatchEvent(new dom.window.Event("selectionchange"));
    });
    await act(() => bold.click());
    assert.ok(changes.some((change) => JSON.stringify(change).includes('"type":"bold"')));
  });

  it("keeps a controlled document unchanged when its owner rejects an edit", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    unmount = () => root.unmount();
    const value = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Hello" }] }] };
    const changes: object[] = [];
    await act(async () => root.render(<RichTextEditor label="Notes" value={value} onChange={(document) => changes.push(document)} />));
    const input = container.querySelector<HTMLElement>('[role="textbox"]');
    const bold = container.querySelector<HTMLButtonElement>('[aria-label="Bold"]');
    assert.ok(input && bold && input.firstChild);
    await act(() => {
      input.focus();
      const range = document.createRange();
      range.selectNodeContents(input.firstChild!);
      const selection = dom.window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      document.dispatchEvent(new dom.window.Event("selectionchange"));
    });
    await act(() => bold.click());
    assert.ok(changes.some((change) => JSON.stringify(change).includes('"type":"bold"')));
    assert.equal(input.querySelector("strong"), null);
  });
});

describe("Tabs", () => {
  it("keeps a selected and focusable tab when tabs are removed", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    unmount = () => root.unmount();
    const tabs = [{ label: "First", content: "First panel" }, { label: "Second", content: "Second panel" }];
    await act(() => root.render(<Tabs tabs={tabs} />));
    await act(() => container.querySelectorAll("button")[1].click());
    await act(() => root.render(<Tabs tabs={tabs.slice(0, 1)} />));
    assert.equal(container.querySelector('[role="tab"]')?.getAttribute("aria-selected"), "true");
    assert.equal(container.querySelector('[role="tab"]')?.getAttribute("tabindex"), "0");
    assert.equal(container.querySelector('[role="tabpanel"]')?.textContent, "First panel");
  });
});

describe("Date range", () => {
  it("prevents submission when the end precedes the start", async () => {
    const form = document.createElement("form");
    document.body.append(form);
    const root = createRoot(form);
    unmount = () => root.unmount();
    await act(() => root.render(<DateRangeField label="Dates" value={{ start: "2026-02-10", end: "2026-02-09" }} onChange={() => {}} startName="start" endName="end" />));
    let valid = true;
    await act(() => { valid = form.checkValidity(); });
    assert.equal(valid, false);
    assert.match(form.textContent ?? "", /End date must be on or after the start date/);
    await act(() => root.render(<DateRangeField label="Dates" value={{ start: "2026-02-10", end: "2026-02-10" }} onChange={() => {}} startName="start" endName="end" />));
    await act(() => { valid = form.checkValidity(); });
    assert.equal(valid, true);
    assert.equal(new dom.window.FormData(form).get("end"), "2026-02-10");
  });
});
after(() => dom.window.close());

describe("Advanced patterns", () => {
  it("navigates and expands a tree using the keyboard", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    unmount = () => root.unmount();
    let selected = "";
    await act(() => root.render(<TreeView label="Files" onSelect={(item) => { selected = item.id; }} items={[{ id: "folder", label: "Folder", children: [{ id: "file", label: "File" }] }, { id: "other", label: "Other" }]} />));
    const folder = container.querySelector<HTMLElement>('[role="treeitem"]');
    assert.ok(folder);
    await act(() => folder.focus());
    await act(() => folder.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })));
    assert.equal(folder.getAttribute("aria-expanded"), "true");
    await act(() => folder.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })));
    assert.match(document.activeElement?.textContent ?? "", /^File/);
    await act(() => document.activeElement?.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
    assert.equal(selected, "file");
    await act(() => document.activeElement?.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true })));
    assert.equal(document.activeElement, folder);
  });

  it("filters and executes a command from the keyboard", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    unmount = () => root.unmount();
    let selected = "";
    await act(() => root.render(<CommandPalette trigger={<Button>Open</Button>} commands={[
      { id: "create", label: "Create", onSelect: () => { selected = "create"; } },
      { id: "invite", label: "Invite", onSelect: () => { selected = "invite"; } },
    ]} />));
    await act(() => container.querySelector("button")?.click());
    const input = document.querySelector<HTMLInputElement>('[role="combobox"]');
    assert.ok(input);
    const setValue = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value")?.set;
    assert.ok(setValue);
    await act(() => {
      setValue.call(input, "invi");
      input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    });
    assert.equal(document.querySelectorAll('[role="option"]').length, 1);
    await act(() => input.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
    assert.equal(selected, "invite");
    assert.equal(document.querySelector('[role="dialog"]'), null);
  });

  it("exposes chart values as a table", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    unmount = () => root.unmount();
    await act(() => root.render(<BarChart title="Visits" data={[{ label: "May", value: 42 }]} />));
    assert.match(container.querySelector("table")?.textContent ?? "", /May42/);
    assert.equal(container.querySelector('.av-bar-chart__rows')?.getAttribute("aria-hidden"), "true");
  });
});

describe("Tooltip", () => {
  it("adds a description without replacing existing descriptions or button behavior", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    unmount = () => root.unmount();
    let clicked = false;
    await act(() => root.render(
      <>
        <span id="existing">Existing help</span>
        <Tooltip label="Save changes">
          <Button aria-describedby="existing" onClick={() => { clicked = true; }}>Save</Button>
        </Tooltip>
      </>,
    ));

    const button = container.querySelector("button");
    assert.ok(button);
    const ids = button.getAttribute("aria-describedby")?.split(" ") ?? [];
    assert.equal(ids[0], "existing");
    assert.equal(document.getElementById(ids[1])?.textContent, "Save changes");
    await act(() => button.click());
    assert.equal(clicked, true);
  });

  it("shows on keyboard focus and dismisses with Escape without moving focus", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    unmount = () => root.unmount();
    await act(() => root.render(<Tooltip label="More details"><Button>Help</Button></Tooltip>));
    const button = container.querySelector("button");
    assert.ok(button);

    await act(() => {
      document.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
      button.focus();
    });
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 100)); });
    assert.equal(document.querySelector(".av-tooltip__popup")?.textContent, "More details");

    await act(async () => {
      button.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    assert.equal(document.querySelector(".av-tooltip__popup"), null);
    assert.equal(document.activeElement, button);
  });

  it("keeps a link tooltip inside its enclosing dialog", async () => {
    const dialog = document.createElement("dialog");
    dialog.open = true;
    document.body.append(dialog);
    const root = createRoot(dialog);
    unmount = () => root.unmount();
    await act(() => root.render(<Tooltip label="Open guide"><a href="#guide">Guide</a></Tooltip>));
    const link = dialog.querySelector("a");
    assert.ok(link);
    await act(() => link.focus());
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 100)); });
    assert.equal(dialog.querySelector(".av-tooltip__popup")?.textContent, "Open guide");
  });
});
