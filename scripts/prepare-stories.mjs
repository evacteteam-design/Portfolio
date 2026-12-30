// One CSF module per component gives Storybook docgen a static component reference.
// The catalog owns the guidance. These fixtures supply real, isolated example states.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const registry = JSON.parse(readFileSync("src/lib/component-registry.json", "utf8"));
const choices = 'options={[{label:"Design",value:"design"},{label:"Operations",value:"ops"}]}';
const chart =
  'title="Open requests" data={[{label:"Mon",value:7},{label:"Tue",value:4},{label:"Wed",value:9}]} selectedIndex={n} onSelect={setN}';
const fixtures = {
  Button: ["SaveChanges", 'children="Save changes"'],
  Badge: ["InReview", 'tone="warning" children="In review"'],
  IconButton: ["AddItem", 'label="Add item" children="+"'],
  Avatar: ["Initials", 'name="Maya Chen"'],
  SearchField: ["FindOrders", 'label="Search orders" value={text} onChange={setText}'],
  QuantityStepper: ["SeatLimit", 'label="Seats" min={0} max={6} value={n} onChange={setN}'],
  SegmentedControl: [
    "SwitchPeriod",
    'label="Period" options={["Week","Month"]} value={text || "Week"} onChange={setText}',
  ],
  TextField: ["CustomerName", 'label="Customer name" required'],
  TextArea: ["HandoffNote", 'label="Handoff note"'],
  TimeField: ["StartTime", 'label="Start time"'],
  AvailabilityCalendar: ["PickDate", 'label="Available dates" days={[{date:"2027-06-10",detail:"$168"},{date:"2027-06-12",detail:"$96"},{date:"2027-07-02",detail:"$120"}]} value={text} onChange={setText}'],
  DateField: ["DueDate", 'label="Due date"'],
  ColorField: ["BrandColor", 'label="Brand color" defaultValue="#0f64aa"'],
  RichTextEditor: ["EditBrief", 'label="Brief"'],
  DateRangeField: ["TravelDates", 'label="Travel dates" value={range} onChange={setRange}'],
  RangeSlider: ["Volume", 'label="Volume" value={n} onChange={setN}'],
  FileDropzone: ["UploadInvoice", 'label="Invoice"'],
  SelectField: [
    "ChooseTeam",
    'label="Team" children={[<option key="1">Design</option>,<option key="2">Operations</option>]}',
  ],
  ComboboxField: ["FindTeam", 'label="Team" ' + choices],
  MultiSelectField: ["NotifyTeams", 'label="Notify teams" ' + choices],
  Checkbox: ["ConfirmTerms", 'label="Accept terms"'],
  Switch: ["ToggleNotifications", 'label="Notifications" checked={on} onChange={setOn}'],
  RadioGroup: ["ChooseOwner", 'legend="Owner" name="owner" ' + choices + " value={text} onChange={setText}"],
  Alert: ["SaveFailed", 'title="Unable to save" tone="danger" children="Your draft is safe. Try again."'],
  Toast: ["LinkCopied", 'title="Link copied" children="Paste it into your message."'],
  ProgressRing: ["HalfComplete", 'label="Completed tasks" value={50}'],
  Progress: ["Uploading", 'label="Uploading files" value={30}'],
  Skeleton: ["LoadingAccount", ""],
  Spinner: ["Saving", 'label="Saving"'],
  EmptyState: ["NoOrders", 'title="No orders" description="Try a different date range."'],
  Modal: [
    "ConfirmDiscard",
    'open={on} onClose={() => setOn(false)} title="Discard draft?" children="Unsaved edits will be lost."',
  ],
  Popover: [
    "ExplainRate",
    'trigger={<button>How is it calculated?</button>} title="Rate" children="Based on the last 30 days."',
  ],
  Drawer: [
    "ReviewOrder",
    'trigger={<button>Review order</button>} title="Order details" children="Delivery tomorrow"',
  ],
  CommandPalette: [
    "FindAction",
    'trigger={<button>Commands</button>} commands={[{id:"open",label:"Open inbox",onSelect:()=>setText("Inbox")}]}',
  ],
  DropdownMenu: [
    "OrderActions",
    'label="Order actions" items={[{label:"Archive", onSelect:()=>setText("Archived")}]}',
  ],
  Tooltip: ["ExplainShortcut", 'label="Press Ctrl K" children={<button>Search</button>}'],
  Accordion: ["DeliveryDetails", 'title="Delivery" children="Delivered in two days"'],
  TreeView: [
    "BrowseFiles",
    'label="Files" items={[{id:"team",label:"Team",children:[{id:"brief",label:"Brief"}]}]}',
  ],
  Tabs: [
    "ChangeOrderView",
    'label="Orders" tabs={[{label:"Pending",content:"Two requests"},{label:"Closed",content:"No requests"}]}',
  ],
  Breadcrumbs: ["OrderPath", 'items={[{label:"Orders",href:"#orders"},{label:"Order 1048"}]}'],
  Pagination: ["BrowsePages", "page={n+1} pageCount={8} onPageChange={page=>setN(page-1)}"],
  ActionRow: ["SelectOrder", 'selected={on} onClick={()=>setOn(!on)} children="Order 1048"'],
  LineChart: ["WeeklyTrend", chart],
  BarChart: ["DailyComparison", chart],
  DataTable: [
    "SortRequests",
    'caption="Requests" columns={[{key:"id",header:"ID"},{key:"team",header:"Team"}]} rows={[{id:1,team:"Design"},{id:2,team:"Finance"}]}',
  ],
  Card: ["OrderSummary", 'children="Order 1048"'],
  Grid: ["TwoColumns", 'children={[<span key="1">Order</span>,<span key="2">Status</span>]}'],
  Stack: ["RelatedActions", 'children={[<button key="1">Save</button>,<button key="2">Cancel</button>]}'],
};
mkdirSync(".storybook/generated", { recursive: true });
const barrel = readFileSync("packages/design-system/src/index.ts", "utf8");
for (const [name, entry] of Object.entries(registry)) {
  const [story, props] = fixtures[name];
  const source = Array.from(barrel.matchAll(/export \{([^}]+)\} from "\.\/(.+?)\.js"/g)).find((m) =>
    m[1]
      .split(",")
      .map((s) => s.trim())
      .includes(name),
  )?.[2];
  if (!source) throw Error("Missing component " + name);
  const state = [
    ["text", "setText", '""'],
    ["n", "setN", 0],
    ["on", "setOn", false],
    ["range", "setRange", '{start:"",end:""}'],
  ]
    .filter(([, setter]) => props.includes(setter))
    .map(([v, set, init]) => "const [" + v + "," + set + "]=useState(" + init + ");")
    .join("\n");
  const src = `import { useState } from "react";
import { ${name} } from "../../packages/design-system/src/${source}";
/** ${entry.description} */
export default {component: ${name}, title: "Library/${entry.section}/${name}",
  parameters:{docs:{description:{component:${JSON.stringify(entry.description)}}}}};
export const ${story} = { render: function Example(){
  ${state}
  return <>${name === "Modal" ? "<button onClick={()=>setOn(true)}>Discard draft</button>" : ""}<${name} ${props}/>${["DropdownMenu", "CommandPalette"].includes(name) ? "<p>{text}</p>" : ""}</>;
}};
`;
  writeFileSync(".storybook/generated/" + name + ".stories.tsx", src);
}
