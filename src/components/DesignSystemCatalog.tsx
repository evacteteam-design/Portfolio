"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { DesignSystemStory, weeklyTasks } from "./DesignSystemStory";
import css from "./design-system-story.module.css";
import {
  ArrowDown,
  BellRing,
  Check,
  ChevronDown,
  Compass,
  Copy,
  Ellipsis,
  Layers,
  LayoutGrid,
  MousePointerClick,
  Palette,
  Search,
  Table2,
  TextCursorInput,
} from "lucide-react";
import {
  Accordion,
  Alert,
  Avatar,
  Badge,
  BarChart,
  ActionRow, LineChart, ProgressRing, QuantityStepper, SearchField, SegmentedControl,
  Breadcrumbs,
  Button,
  Card,
  Checkbox,
  ColorField,
  ComboboxField,
  CommandPalette,
  DataTable,
  DateField,
  DateRangeField,
  Drawer,
  DropdownMenu,
  EmptyState,
  FileDropzone,
  Grid,
  IconButton,
  Modal,
  MultiSelectField,
  Pagination,
  Popover,
  Progress,
  RadioGroup,
  RangeSlider,
  RichTextEditor,
  SelectField,
  Skeleton,
  Spinner,
  Stack,
  Switch,
  Tabs,
  TextArea,
  TextField,
  TimeField,
  Toast,
  Tooltip,
  TreeView,
  type ButtonVariant,
  type ComponentSize,
  type DataTableColumn,
} from "@akhil-vanga/design-system";

const sections = [
  { id: "case-study", label: "Case study", icon: Compass },
  { id: "foundations", label: "Foundations", icon: Palette },
  { id: "actions", label: "Actions", icon: MousePointerClick },
  { id: "forms", label: "Forms & inputs", icon: TextCursorInput },
  { id: "feedback", label: "Feedback", icon: BellRing },
  { id: "overlays", label: "Overlays", icon: Layers },
  { id: "navigation", label: "Navigation", icon: Compass },
  { id: "data", label: "Data display", icon: Table2 },
  { id: "layout", label: "Layout", icon: LayoutGrid },
];

const searchableComponents = [
  { name: "Button", section: "actions", terms: "button action primary secondary ghost danger sizes loading" },
  { name: "Badge", section: "actions", terms: "badge tag status chip" },
  { name: "Avatar", section: "actions", terms: "avatar profile image initials" },
  { name: "Icon button", section: "actions", terms: "icon only button action accessible label" },
  { name: "Search field", section: "forms", terms: "search find query filter input" },
  { name: "Quantity stepper", section: "forms", terms: "quantity stepper number count increment decrement" },
  { name: "Segmented control", section: "forms", terms: "segmented switch filter buttons options" },
  { name: "Progress ring", section: "feedback", terms: "ring progress circle completion percentage donut" },
  { name: "Action row", section: "data", terms: "select list row item details button" },
  { name: "Line chart", section: "data", terms: "chart graph trend line time series" },
  { name: "Text field", section: "forms", terms: "input text email password field label validation" },
  { name: "Text area", section: "forms", terms: "textarea multiline form" },
  { name: "Date field", section: "forms", terms: "date picker calendar date input datepicker" },
  { name: "Date range", section: "forms", terms: "date range start end calendar" },
  { name: "Time picker", section: "forms", terms: "time picker hours minutes input" },
  { name: "Color picker", section: "forms", terms: "color colour picker hex input" },
  { name: "Rich-text editor", section: "forms", terms: "rich text editor formatting bold italic document" },
  { name: "Range slider", section: "forms", terms: "slider range volume control" },
  { name: "File dropzone", section: "forms", terms: "upload file drag drop attachment" },
  { name: "Select", section: "forms", terms: "dropdown select option form" },
  { name: "Combobox", section: "forms", terms: "search filter select option" },
  { name: "Multi-select", section: "forms", terms: "multiple select search options chips" },
  { name: "Checkbox", section: "forms", terms: "checkbox consent form" },
  { name: "Switch", section: "forms", terms: "toggle switch setting" },
  { name: "Radio group", section: "forms", terms: "radio choice form" },
  { name: "Alert", section: "feedback", terms: "alert banner info error warning success" },
  { name: "Toast", section: "feedback", terms: "toast notification message" },
  { name: "Progress", section: "feedback", terms: "progress bar loading completion" },
  { name: "Skeleton", section: "feedback", terms: "skeleton loading placeholder" },
  { name: "Spinner", section: "feedback", terms: "spinner loading progress" },
  { name: "Empty state", section: "feedback", terms: "empty state no results" },
  { name: "Modal", section: "overlays", terms: "dialog modal overlay" },
  { name: "Popover", section: "overlays", terms: "popover popup help context overlay" },
  { name: "Drawer", section: "overlays", terms: "drawer side panel overlay" },
  { name: "Command palette", section: "overlays", terms: "command palette search actions" },
  { name: "Dropdown menu", section: "overlays", terms: "menu dropdown actions" },
  { name: "Tooltip", section: "overlays", terms: "tooltip hint hover" },
  { name: "Accordion", section: "overlays", terms: "accordion disclosure collapse" },
  { name: "Tabs", section: "navigation", terms: "tabs tablist navigation" },
  { name: "Breadcrumbs", section: "navigation", terms: "breadcrumbs navigation path" },
  { name: "Pagination", section: "navigation", terms: "pagination pages next previous" },
  { name: "Tree view", section: "navigation", terms: "tree hierarchy folders navigation" },
  { name: "Data table", section: "data", terms: "table rows columns data grid filter sort search pagination responsive sticky" },
  { name: "Bar chart", section: "data", terms: "chart graph data visualization bars" },
  { name: "Card", section: "layout", terms: "card surface panel" },
  { name: "Grid", section: "layout", terms: "grid layout columns responsive" },
  { name: "Stack", section: "layout", terms: "stack layout vertical spacing" },
];

const projectTools = [
  { value: "figma", label: "Figma" },
  { value: "sketch", label: "Sketch" },
  { value: "storybook", label: "Storybook" },
  { value: "framer", label: "Framer" },
];

function isButtonVariant(value: string): value is ButtonVariant {
  return ["primary", "secondary", "ghost", "danger"].includes(value);
}

function isComponentSize(value: string): value is ComponentSize {
  return ["sm", "md", "lg"].includes(value);
}

function useCodeCopy(code: string) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
  }

  return { copyState, copyCode, resetCopy: () => setCopyState("idle") };
}

function CodeSample({ code, children }: { code: string; children?: ReactNode }) {
  const panelId = useId();
  const [showCode, setShowCode] = useState(false);
  const { copyState, copyCode, resetCopy } = useCodeCopy(code);

  function toggleCode() {
    const next = !showCode;
    setShowCode(next);
    if (next) resetCopy();
  }

  const controls = (
    <div className="mt-4 border-t border-[var(--border)] pt-3">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          className="text-[length:var(--type-size-caption)] font-semibold text-[var(--accent)] hover:underline"
          onClick={toggleCode}
          aria-expanded={showCode}
          aria-controls={panelId}
        >
          {showCode ? "Hide code" : "View code"}
        </button>
        {showCode && (
          <button type="button" className="text-[length:var(--type-size-caption)] font-medium text-[var(--ink3)] hover:text-[var(--ink)]" onClick={copyCode}>
            {copyState === "copied" ? "Copied" : copyState === "error" ? "Copy unavailable" : "Copy"}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {children === undefined ? controls : (
        <div className="flex min-w-0 flex-col">
          {children}
          {controls}
        </div>
      )}
      <div id={panelId} aria-hidden={!showCode} inert={!showCode} className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${showCode ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <div className="min-h-0 overflow-hidden">
          <pre tabIndex={0} className="catalog-code mt-3 overflow-x-auto rounded-lg bg-[var(--color-code-background)] p-4 text-[length:var(--type-size-caption)] leading-relaxed text-[var(--color-code-foreground)]">
            <code>{code}</code>
          </pre>
          {copyState === "error" && (
            <p className="mt-2 text-[length:var(--type-size-caption)] text-[var(--danger)]" role="status">
              Clipboard access was blocked. You can still select and copy the code above.
            </p>
          )}
        </div>
      </div>
    </>
  );
}

function SetupSnippet({ label, code }: { label: string; code: string }) {
  const { copyState, copyCode } = useCodeCopy(code);
  return (
    <div className="mt-4 min-w-0 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--color-code-background)]">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-3">
        <span className="font-detail text-[length:var(--type-size-caption)] font-medium text-[var(--ink2)]">{label}</span>
        <button
          type="button"
          className="inline-flex min-h-11 items-center gap-1.5 text-[length:var(--type-size-caption)] font-semibold text-[var(--accent)] hover:underline"
          aria-label={`Copy ${label}`}
          onClick={copyCode}
        >
          {copyState === "copied" ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          {copyState === "copied" ? "Copied" : "Copy"}
        </button>
      </div>
      <pre tabIndex={0} className="catalog-code overflow-x-auto whitespace-pre-wrap break-words p-3 text-[length:var(--type-size-caption)] leading-relaxed text-[var(--color-code-foreground)]"><code>{code}</code></pre>
      <p className={copyState === "error" ? "px-3 pb-3 text-[length:var(--type-size-caption)] text-[var(--danger)]" : "av-sr-only"} role="status">
        {copyState === "error" ? "Clipboard access was blocked. Select and copy the code above." : copyState === "copied" ? `${label} copied.` : ""}
      </p>
    </div>
  );
}

function Showcase({
  id,
  title,
  description,
  tags,
  code,
  children,
}: {
  id: string;
  title: string;
  description: string;
  tags: string;
  code: string;
  children: ReactNode;
}) {
  return (
    <article
      id={id}
      data-component-name={`${title.toLowerCase()} ${tags.toLowerCase()}`}
      className="row-span-2 grid min-w-0 scroll-mt-24 grid-rows-subgrid gap-y-0 rounded-xl border border-[var(--border)] bg-[var(--av-color-canvas)] p-5"
    >
      <CodeSample code={code}>
        <div className="mb-4">
          <h3 className="text-[length:var(--type-size-body-md)] font-semibold text-[var(--ink)]">{title}</h3>
          <p className="mt-1 break-words text-[length:var(--type-size-caption)] leading-relaxed text-[var(--ink3)]">{description}</p>
        </div>
        <div className="flex min-h-20 grow flex-wrap items-center gap-3 py-4">
          {children}
        </div>
      </CodeSample>
    </article>
  );
}

const taskTrend = weeklyTasks.map(({ label, value }) => ({ label: label.slice(0, 3), value }));

const trendCode = `"use client";

import { useState } from "react";
import { LineChart } from "@akhil-vanga/design-system";

const days = [
${taskTrend.map(({ label, value }) => `  { label: "${label}", value: ${value} },`).join("\n")}
];

export function TaskTrend() {
  const [day, setDay] = useState(0);
  return (
    <>
      <LineChart title="Tasks completed" data={days}
        selectedIndex={day} onSelect={setDay} />
      <p role="status">{days[day].label} · {days[day].value} tasks completed</p>
    </>
  );
}`;

function TaskTrend() {
  const [day, setDay] = useState(0);
  return (
    <div className="w-full max-w-xl">
      <LineChart title="Tasks completed" data={taskTrend} selectedIndex={day} onSelect={setDay} />
      <p role="status">{taskTrend[day].label} · {taskTrend[day].value} tasks completed</p>
    </div>
  );
}

function FoundationTokens() {
  const tokens = [
    { name: "Brand", token: "--av-color-brand", color: "var(--av-color-brand)" },
    { name: "Ink", token: "--av-color-ink", color: "var(--av-color-ink)" },
    { name: "Muted", token: "--av-color-muted", color: "var(--av-color-muted)" },
    { name: "Border", token: "--av-color-border", color: "var(--av-color-border)" },
    { name: "Surface", token: "--av-color-surface", color: "var(--av-color-surface)" },
    { name: "Success", token: "--av-color-success", color: "var(--av-color-success)" },
    { name: "Warning", token: "--av-color-warning", color: "var(--av-color-warning)" },
    { name: "Danger", token: "--av-color-danger", color: "var(--av-color-danger)" },
  ];

  return (
    <section id="foundations" className="scroll-mt-24">
      <div className="mb-5">
        <h2 className="text-3xl text-[var(--black)]">Foundations</h2>
        <p className="mt-2 max-w-2xl text-[length:var(--type-size-caption)] leading-relaxed text-[var(--ink2)]">
          Design tokens are shared values for colors, type, corner radius and focus rings.
          The library stores them as CSS variables so you can change a value in one place.
        </p>
        <p className="mt-2 max-w-2xl text-[length:var(--type-size-caption)] leading-relaxed text-[var(--ink2)]">
          For example, changing the brand color updates primary buttons and focus rings together.
          Success, warning and error messages have their own colors.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tokens.map((token) => (
          <div className="min-w-0 border-t border-[var(--border)] pt-3" key={token.name}>
            <div className="mb-3 h-9 rounded-md border border-black/5" style={{ background: token.color }} />
            <p className="text-[length:var(--type-size-caption)] font-semibold text-[var(--ink)]">{token.name}</p>
            <code className="text-[length:var(--type-size-caption)] text-[var(--ink3)]">{token.token}</code>
          </div>
        ))}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="border-t border-[var(--border)] py-4">
          <h3 className="mb-3 text-lg font-semibold text-[var(--ink)]">Typography</h3>
          <p className="text-sm text-[var(--ink2)]">Baloo 2 · Headings, body text and interface controls</p>
          <p className="mt-1 font-detail text-[length:var(--type-size-caption)] text-[var(--ink3)]">Poppins · small labels, numbers and code</p>
          <p className="mt-3 text-[length:var(--type-size-caption)] text-[var(--ink3)]">--av-font-heading · --av-font-body · --av-font-mono · --av-text-caption · --av-text-sm</p>
        </div>
        <div className="border-t border-[var(--border)] py-4">
          <h3 className="mb-3 text-lg font-semibold text-[var(--ink)]">Corner radius</h3>
          <div className="flex flex-wrap items-end gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-lg border border-[var(--border)] bg-[var(--white)] text-[length:var(--type-size-caption)] text-[var(--ink3)]">8px</div>
            <div className="grid h-12 w-12 place-items-center rounded-xl border border-[var(--border)] bg-[var(--white)] text-[length:var(--type-size-caption)] text-[var(--ink3)]">12px</div>
            <div className="grid h-14 w-14 place-items-center rounded-2xl border border-[var(--border)] bg-[var(--white)] text-[length:var(--type-size-caption)] text-[var(--ink3)]">16px</div>
            <span className="text-[length:var(--type-size-caption)] text-[var(--ink3)]">Small, medium and large corners at the default text size.</span>
          </div>
        </div>
      </div>
      <CodeSample code={`/* Import once in your app's global stylesheet */\n@import "@akhil-vanga/design-system/styles.css";\n\n/* Override tokens to apply your brand */\n:root {\n  --av-color-brand: #6750a4;\n  --av-color-brand-hover: #493879;\n  --av-color-success-surface: #e6f4ea;\n  --av-font-body: "Your Brand Font", sans-serif;\n  --av-text-sm: 1rem;\n  --av-radius-sm: 0.375rem;\n}`} />
    </section>
  );
}

function SectionLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Design system sections" className="grid grid-cols-2 gap-1 sm:grid-cols-4 lg:grid-cols-1">
      {sections.map(({ icon: Icon, id, label }) => (
        <a
          key={id}
          href={`#${id}`}
          data-native-scroll=""
          onClick={onNavigate}
          className="flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-[length:var(--type-size-body-sm)] font-medium text-[var(--ink2)] transition hover:bg-[var(--surface)] hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)]"
        >
          <Icon className="size-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
          {label}
        </a>
      ))}
    </nav>
  );
}

export function DesignSystemCatalog() {
  const [query, setQuery] = useState("");
  const [office, setOffice] = useState("Seattle");
  const [term, setTerm] = useState("");
  const [seats, setSeats] = useState(2);
  const [period, setPeriod] = useState("Week");
  const [sectionsOpen, setSectionsOpen] = useState(false);
  const sectionsRef = useRef<HTMLDivElement>(null);
  const sectionsButtonRef = useRef<HTMLButtonElement>(null);
  const [switchOn, setSwitchOn] = useState(true);
  const [radio, setRadio] = useState("monthly");
  const [page, setPage] = useState(2);
  const [modalOpen, setModalOpen] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [buttonVariant, setButtonVariant] = useState<ButtonVariant>("primary");
  const [buttonSize, setButtonSize] = useState<ComponentSize>("md");
  const [buttonDisabled, setButtonDisabled] = useState(false);
  const [buttonLoading, setButtonLoading] = useState(false);
  const [rangeValue, setRangeValue] = useState(68);
  const [launchDate, setLaunchDate] = useState("2026-12-04");
  const [projectDates, setProjectDates] = useState({ start: "", end: "" });
  const [lastCommand, setLastCommand] = useState("");
  const [selectedTreeItem, setSelectedTreeItem] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const visibleComponents = useMemo(
    () => searchableComponents.filter((component) => `${component.name} ${component.terms}`.toLowerCase().includes(normalizedQuery)),
    [normalizedQuery],
  );
  const visibleIds = new Set(visibleComponents.map((component) => component.name));
  const show = (name: string) => visibleIds.has(name);
  const visibleSections = new Set(visibleComponents.map(component => component.section));
  const searchRef = useRef<HTMLInputElement>(null);

  // A case study link can target a component currently hidden by the catalog search.
  function revealLinkTarget(event: React.MouseEvent<HTMLDivElement>) {
    if (normalizedQuery && event.target instanceof Element && event.target.closest('a[href^="#"]')) {
      flushSync(() => setQuery(""));
    }
  }

  useEffect(() => {
    if (!sectionsOpen) return;
    const closeOnOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !sectionsRef.current?.contains(event.target)) setSectionsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setSectionsOpen(false);
      sectionsButtonRef.current?.focus();
    };
    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setSectionsOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [sectionsOpen]);

  const people = [
    { id: 1, name: "Maya Chen", role: "Product designer", status: "Active" },
    { id: 2, name: "Jordan Lee", role: "Engineer", status: "Review" },
    { id: 3, name: "Priya Shah", role: "Product manager", status: "Active" },
    { id: 4, name: "Ethan Brooks", role: "Engineer", status: "Invited" },
    { id: 5, name: "Sofia Martinez", role: "Product designer", status: "Active" },
    { id: 6, name: "Noah Williams", role: "Researcher", status: "Review" },
    { id: 7, name: "Amara Okafor", role: "Engineer", status: "Active" },
    { id: 8, name: "Leo Kim", role: "Product manager", status: "Invited" },
    { id: 9, name: "Isabella Rossi", role: "Researcher", status: "Active" },
    { id: 10, name: "Mateo Alvarez", role: "Engineer", status: "Active" },
    { id: 11, name: "Ava Thompson", role: "Product designer", status: "Invited" },
  ];
  const departments = ["Design", "Engineering", "Product", "Research", "Operations"];
  const locations = ["San Francisco", "New York", "London", "Toronto", "Remote"];
  type TeamTableRow = {
    id: number;
    name: string;
    role: string;
    status: string;
    department: string;
    location: string;
    projects: number;
    startDate: string;
    tasks: number;
    reviews: number;
    email: string;
    lead: string;
    timezone: string;
    capacity: number;
    updated: string;
  };
  const tablePeople: TeamTableRow[] = Array.from({ length: 100 }, (_, index) => {
    const person = people[index % people.length];
    return {
      ...person,
      id: index + 1,
      name: `Team member ${String(index + 1).padStart(3, "0")}`,
      department: departments[index % departments.length],
      location: locations[Math.floor(index / departments.length) % locations.length],
      projects: (index % 8) + 1,
      startDate: `202${index % 5}-${String((index % 12) + 1).padStart(2, "0")}-01`,
      tasks: (index % 25) + 1,
      reviews: (index % 10) + 1,
      email: `member${String(index + 1).padStart(3, "0")}@example.com`,
      lead: people[(index + 2) % people.length].name,
      timezone: ["UTC-08:00", "UTC-05:00", "UTC+00:00", "UTC+01:00"][index % 4],
      capacity: 60 + (index % 5) * 10,
      updated: `2025-${String((index % 12) + 1).padStart(2, "0")}-15`,
    };
  });
  const tableColumns: Array<DataTableColumn<TeamTableRow>> = [
    { key: "id", header: "ID", compact: true, align: "center" },
    { key: "name", header: "Member", render: (value) => <span className="inline-flex items-center gap-2.5"><Avatar name={String(value)} size="sm" /><span className="font-semibold text-[var(--ink)]">{String(value)}</span></span> },
    { key: "role", header: "Role", filterOptions: ["Engineer", "Product designer", "Product manager", "Researcher"].map((value) => ({ label: value, value })) },
    { key: "status", header: "Status", compact: true, filterOptions: ["Active", "Review", "Invited"].map((value) => ({ label: value, value })), render: (value) => <Badge tone={value === "Active" ? "success" : value === "Review" ? "warning" : "neutral"}>{String(value)}</Badge> },
    { key: "department", header: "Department" },
    { key: "location", header: "Location" },
    { key: "projects", header: "Projects", compact: true },
    { key: "startDate", header: "Start date" },
    { key: "tasks", header: "Tasks", compact: true },
    { key: "reviews", header: "Reviews", compact: true },
    { key: "email", header: "Email" },
    { key: "lead", header: "Team lead" },
    { key: "timezone", header: "Time zone", compact: true },
    { key: "capacity", header: "Capacity", compact: true, render: (value) => `${value}%` },
    { key: "updated", header: "Updated" },
  ];

  return (
    <div className="av-root min-h-screen bg-[var(--white)]" onClickCapture={revealLinkTarget}>
      <DesignSystemStory count={searchableComponents.length} />
      <div id="catalog" tabIndex={-1} className={`${css.gutter} scroll-mt-16 pt-10 lg:pt-14`}>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-b border-[var(--border)] pb-6">
          <div>
            <h2 className="home-title">Component <em className="text-[var(--accent)]">catalog.</em></h2>
            <p className="home-detail mt-2 text-[var(--ink2)]">
              React 18+ · TypeScript · CSS tokens · v0.1.0 preview
            </p>
          </div>
          <a href="#getting-started" className="av-button av-button--primary shrink-0">
            Get started <ArrowDown className="ml-2 size-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className={`${css.gutter} grid gap-8 py-8 lg:grid-cols-[190px_minmax(0,1fr)] lg:gap-10 lg:py-12`}>
        <aside data-lenis-prevent="" className="relative lg:sticky lg:top-24 lg:h-fit lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:overscroll-contain lg:border-r lg:border-[var(--border)] lg:py-1.5 lg:pl-1.5 lg:pr-5">
          <div className="flex items-start gap-2 lg:block">
            <label className="relative block min-w-0 flex-1">
              <span className="av-sr-only">Search components</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--ink2)]" aria-hidden="true" />
              <input
                className="av-input"
                style={{ paddingInlineStart: "2.5rem", fontSize: "var(--av-text-base)" }}
                type="search"
                ref={searchRef}
                value={query}
                onChange={(event) => setQuery(event.currentTarget.value)}
                placeholder="Search library"
              />
            </label>
            <div ref={sectionsRef} className="contents lg:hidden">
              <button
                ref={sectionsButtonRef}
                type="button"
                aria-expanded={sectionsOpen}
                aria-controls={sectionsOpen ? "catalog-sections-panel" : undefined}
                onClick={() => setSectionsOpen((open) => !open)}
                className="av-button av-button--secondary shrink-0"
                style={{ minHeight: "2.75rem" }}
              >
                Sections <ChevronDown className={`size-4 text-[var(--accent)] transition-transform ${sectionsOpen ? "rotate-180" : ""}`} aria-hidden="true" />
              </button>
              {sectionsOpen && (
                <div id="catalog-sections-panel" data-lenis-prevent="" className="absolute inset-x-0 top-full z-20 mt-2 max-h-[min(60dvh,26rem)] overflow-y-auto overscroll-contain rounded-xl border border-[var(--border)] bg-[var(--av-color-canvas)] p-2 shadow-lg">
                  <SectionLinks onNavigate={() => setSectionsOpen(false)} />
                </div>
              )}
            </div>
          </div>
          <div className="mt-4 hidden lg:block">
            <SectionLinks />
          </div>
        </aside>

        <div className="min-w-0 space-y-12">
          {normalizedQuery && (
            <div className="flex flex-wrap items-center gap-3">
              <p role="status" className="text-base text-[var(--ink)]">
                {visibleComponents.length === 0 ? "No matching components. Try a name like “Button” or “Table”." :
                  `${visibleComponents.length} matching component${visibleComponents.length === 1 ? "" : "s"}`}
              </p>
              <Button variant="ghost" onClick={() => { setQuery(""); searchRef.current?.focus(); }}>Clear search</Button>
            </div>
          )}
          {!normalizedQuery && <FoundationTokens />}

          <section id="actions" hidden={!visibleSections.has("actions")} className="scroll-mt-24">
            <SectionHeading title="Actions" detail="Make the primary action easy to spot and give each button a clear label." />
            {show("Button") && <Showcase id="button" title="Button" tags="action primary secondary ghost danger sizes loading" description="Use one primary action for the next step. Keep alternatives secondary and use the danger variant for destructive actions." code={`import { Button } from "@akhil-vanga/design-system";\n\n<Button variant="primary" size="md">Create project</Button>\n<Button variant="secondary" disabled>Unavailable</Button>\n<Button variant="primary" loading>Saving</Button>`}>
              <Button>Primary action</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger">Destructive</Button>
              <Button size="sm" variant="secondary">Small</Button>
              <Button size="lg">Large</Button>
              <Button loading>Saving</Button>
              <div className="w-full border-t border-[var(--border)] pt-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-[length:var(--type-size-caption)] font-semibold text-[var(--ink)]">Try different button states</p>
                  <Badge tone="brand">Interactive</Badge>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <SelectField
                    label="variant"
                    value={buttonVariant}
                    onChange={(event) => {
                      const value = event.currentTarget.value;
                      if (isButtonVariant(value)) setButtonVariant(value);
                    }}
                  >
                    <option value="primary">primary</option>
                    <option value="secondary">secondary</option>
                    <option value="ghost">ghost</option>
                    <option value="danger">danger</option>
                  </SelectField>
                  <SelectField
                    label="size"
                    value={buttonSize}
                    onChange={(event) => {
                      const value = event.currentTarget.value;
                      if (isComponentSize(value)) setButtonSize(value);
                    }}
                  >
                    <option value="sm">sm</option>
                    <option value="md">md</option>
                    <option value="lg">lg</option>
                  </SelectField>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-4">
                  <Checkbox label="disabled" checked={buttonDisabled} onChange={(event) => setButtonDisabled(event.currentTarget.checked)} />
                  <Checkbox label="loading" checked={buttonLoading} onChange={(event) => setButtonLoading(event.currentTarget.checked)} />
                  <Button variant={buttonVariant} size={buttonSize} disabled={buttonDisabled} loading={buttonLoading}>
                    Try it out
                  </Button>
                </div>
              </div>
            </Showcase>}
            <div className="mt-4 grid gap-4 sm:grid-cols-2 min-[100rem]:grid-cols-3">
              {show("Badge") && <Showcase id="badge" title="Badge" tags="tag chip status" description="Show a short status, category or count beside the item it describes." code={`import { Badge } from "@akhil-vanga/design-system";\n\n<Badge tone="success">Published</Badge>\n<Badge tone="warning">In review</Badge>`}>
                <Badge tone="brand">New</Badge><Badge tone="success">Published</Badge><Badge tone="warning">In review</Badge><Badge tone="danger">Blocked</Badge>
              </Showcase>}
              {show("Icon button") && <Showcase id="icon-button" title="Icon button" tags="icon only button action accessible label" description="Use a familiar icon when space is tight. Give it a label that names the action." code={`import { IconButton } from "@akhil-vanga/design-system";\nimport { Ellipsis } from "lucide-react";\n\n<IconButton label="More options"><Ellipsis size={18} aria-hidden="true" /></IconButton>`}>
                <IconButton label="More options"><Ellipsis size={18} aria-hidden="true" /></IconButton><span className="text-[length:var(--type-size-caption)] text-[var(--ink2)]">Every icon button requires an accessible name.</span>
              </Showcase>}
              {show("Avatar") && <Showcase id="avatar" title="Avatar" tags="profile image initials" description="Show a person’s photo or use their initials when a photo is unavailable." code={`import { Avatar } from "@akhil-vanga/design-system";\n\n<Avatar name="Akhil Vanga" size="md" />`}>
                <Avatar name="Akhil Vanga" size="sm" /><Avatar name="Maya Chen" /><Avatar name="Jordan Lee" size="lg" />
                <span className="text-[length:var(--type-size-caption)] text-[var(--ink2)]">Akhil Vanga · Maya Chen · Jordan Lee</span>
              </Showcase>}
            </div>
          </section>

          <section id="forms" hidden={!visibleSections.has("forms")} className="scroll-mt-24">
            <SectionHeading title="Forms & inputs" detail="Choose a control based on what people need to enter and how many choices they have." />
            <div className="grid gap-4 md:grid-cols-2 min-[100rem]:grid-cols-3">
              {show("Search field") && <Showcase id="search-field" title="Search field" tags="search query filter" description="Filter the items on screen as someone types. Keep the query visible so they can change it." code={`import { SearchField } from "@akhil-vanga/design-system";\n\n<SearchField label="Find a city" value={query} onChange={setQuery} />`}>
                <SearchField label="Find a city" value={term} onChange={setTerm} />
                <p role="status">{["Boston","Chicago","Denver","Seattle"].filter(city => city.toLowerCase().includes(term.toLowerCase())).join(" · ") || "No cities found."}</p>
              </Showcase>}
              {show("Quantity stepper") && <Showcase id="quantity-stepper" title="Quantity stepper" tags="quantity stepper count" description="Use for small changes in whole numbers. Set a minimum and maximum to make the limits clear." code={`import { QuantityStepper } from "@akhil-vanga/design-system";\n\n<QuantityStepper label="Seats" min={1} max={6} value={seats} onChange={setSeats} />`}>
                <span>Seats per booking</span>
                <QuantityStepper label="Seats" min={1} max={6} value={seats} onChange={setSeats} />
              </Showcase>}
              {show("Segmented control") && <Showcase id="segmented-control" title="Segmented control" tags="segmented filter buttons" description="Switch between a few mutually exclusive options without leaving the current view." code={`import { SegmentedControl } from "@akhil-vanga/design-system";\n\n<SegmentedControl label="Period" options={["Day","Week","Month"]} value={period} onChange={setPeriod} />`}>
                <SegmentedControl label="Period" options={["Day","Week","Month"]} value={period} onChange={setPeriod} />
              </Showcase>}
              {show("Text field") && <Showcase id="text-field" title="Text field" tags="input text email password label validation" description="Use for a short answer, such as an email address. The field links its label, hint and error to the input." code={`import { TextField } from "@akhil-vanga/design-system";\n\n<TextField label="Work email" type="email" placeholder="you@company.com" hint="We'll never share your email." />`}>
                <div className="w-full max-w-sm"><TextField label="Work email" type="email" placeholder="you@company.com" hint="We'll never share your email." /></div>
              </Showcase>}
              {show("Text area") && <Showcase id="text-area" title="Text area" tags="textarea multiline form" description="Give longer answers room to wrap across lines. Labels, hints and errors work the same way as in a text field." code={`import { TextArea } from "@akhil-vanga/design-system";\n\n<TextArea label="Project notes" placeholder="Share a few details…" rows={3} />`}>
                <div className="w-full"><TextArea label="Project notes" placeholder="Share a few details…" rows={2} /></div>
              </Showcase>}
              {show("Time picker") && <Showcase id="time-picker" title="Time picker" tags="time hours minutes" description="Type a time or choose one from a 24-hour clock. Set the earliest time, latest time and interval." code={`import { TimeField } from "@akhil-vanga/design-system";\n\n<TimeField label="Meeting time" name="meetingTime" min="09:00" max="17:00" />`}>
                <div className="w-full max-w-sm"><TimeField label="Meeting time" name="meetingTime" min="09:00" max="17:00" hint="Use 24-hour time, between 09:00 and 17:00." /></div>
              </Showcase>}
              {show("Color picker") && <Showcase id="color-picker" title="Color picker" tags="color colour hex" description="Choose a color with the device’s color picker. The field returns a hex value without transparency." code={`import { ColorField } from "@akhil-vanga/design-system";\n\n<ColorField label="Accent color" name="accentColor" defaultValue="#0f64aa" />`}>
                <div className="w-full max-w-sm"><ColorField label="Accent color" name="accentColor" defaultValue="#0f64aa" hint="Choose an opaque color." /></div>
              </Showcase>}
              {show("Rich-text editor") && <Showcase id="rich-text-editor" title="Rich-text editor" tags="rich text formatting editor" description="Use when people need headings, lists or emphasis. The editor saves the formatted text as Tiptap JSON." code={`import { RichTextEditor, type RichTextDocument } from "@akhil-vanga/design-system";\n\n<RichTextEditor label="Project notes" onChange={(document: RichTextDocument) => saveDocument(document)} />`}>
                <div className="w-full"><RichTextEditor label="Project notes editor" hint="Select text to apply formatting." defaultValue={{ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Write your project notes here." }] }] }} /></div>
              </Showcase>}
              {show("Date field") && <Showcase id="date-field" title="Date field" tags="date picker calendar date input" description="Type a date or choose one from the calendar. You can set the earliest and latest dates. On phones, the calendar opens from the bottom." code={`import { DateField } from "@akhil-vanga/design-system";\n\nconst [launchDate, setLaunchDate] = useState("2026-12-04");\n\n<DateField\n  label="Launch date"\n  value={launchDate}\n  onChange={setLaunchDate}\n  min="2026-01-01"\n  name="launchDate"\n/>`}>
                <div className="w-full max-w-sm"><DateField label="Launch date" value={launchDate} onChange={setLaunchDate} min="2026-01-01" name="launchDate" hint="Dates before Jan 1, 2026 aren't available." /></div>
              </Showcase>}
              {show("Date range") && <Showcase id="date-range" title="Date range" tags="date range start end calendar" description="Choose a start and end date. The end date can’t come before the start date. Both values use YYYY-MM-DD." code={`import { useState } from "react";\nimport { DateRangeField } from "@akhil-vanga/design-system";\n\nconst [dates, setDates] = useState({ start: "", end: "" });\n\n<DateRangeField label="Project dates" value={dates} onChange={setDates} startName="start" endName="end" />`}>
                <div className="w-full"><DateRangeField label="Project dates" value={projectDates} onChange={setProjectDates} startName="start" endName="end" /></div>
              </Showcase>}
              {show("Range slider") && <Showcase id="range-slider" title="Range slider" tags="slider range volume control" description="Use a slider when an approximate value is enough. Drag the handle or use the arrow keys to adjust the value." code={`import { RangeSlider } from "@akhil-vanga/design-system";\n\n<RangeSlider label="Volume" min={0} max={100} value={volume} onChange={setVolume} />`}>
                <div className="w-full max-w-sm"><RangeSlider label="Prototyping progress" value={rangeValue} onChange={setRangeValue} /></div>
              </Showcase>}
              {show("File dropzone") && <Showcase id="file-dropzone" title="File upload" tags="upload file drag drop attachment" description="Let people drop files or choose them from their device. List accepted formats before they select a file." code={`import { FileDropzone } from "@akhil-vanga/design-system";\n\n<FileDropzone label="Add attachments" accept="image/*,.pdf" multiple />`}>
                <div className="w-full"><FileDropzone label="Drop files here or browse" hint="PNG, JPG or PDF" accept="image/png,image/jpeg,.pdf" multiple /></div>
              </Showcase>}
              {show("Select") && <Showcase id="select" title="Select" tags="dropdown option form" description="Use a select when people can scan a short list. For a longer list they need to search, use a combobox." code={`import { SelectField } from "@akhil-vanga/design-system";\n\n<SelectField label="Team size" defaultValue="">\n  <option value="" disabled>Select a team size</option>\n  <option value="small">1–10 people</option>\n</SelectField>`}>
                <div className="w-full max-w-sm"><SelectField label="Team size" defaultValue=""><option value="" disabled>Select a team size</option><option value="small">1–10 people</option><option value="medium">11–50 people</option><option value="large">51+ people</option></SelectField></div>
              </Showcase>}
              {show("Combobox") && <Showcase id="combobox" title="Combobox" tags="search filter select option" description="Use this when people know part of a name and need to narrow the list as they type." code={`import { ComboboxField } from "@akhil-vanga/design-system";\n\nconst tools = [{ value: "figma", label: "Figma" }, { value: "sketch", label: "Sketch" }];\n<ComboboxField label="Primary tool" name="tool" options={tools} />`}>
                <div className="w-full max-w-sm"><ComboboxField label="Primary tool" name="tool" options={projectTools} /></div>
              </Showcase>}
              {show("Multi-select") && <Showcase id="multi-select" title="Multi-select" tags="multiple select search options chips" description="Search for and select multiple options. Selected items can be removed using the keyboard." code={`import { MultiSelectField } from "@akhil-vanga/design-system";\n\nconst tools = [{ value: "figma", label: "Figma" }, { value: "sketch", label: "Sketch" }];\n<MultiSelectField label="Tools" name="tools" options={tools} />`}>
                <div className="w-full max-w-sm"><MultiSelectField label="Tools" name="tools" options={projectTools} /></div>
              </Showcase>}
              {show("Checkbox") && <Showcase id="checkbox" title="Checkbox" tags="consent form" description="Let people choose options independently or confirm a decision before continuing." code={`import { Checkbox } from "@akhil-vanga/design-system";\n\n<Checkbox label="Send me product updates" />`}>
                <Checkbox label="Send me product updates" defaultChecked />
              </Showcase>}
              {show("Switch") && <Showcase id="switch" title="Switch" tags="toggle setting" description="Use for a setting that takes effect as soon as someone turns it on or off." code={`import { Switch } from "@akhil-vanga/design-system";\n\n<Switch label="Enable notifications" checked={enabled} onChange={setEnabled} />`}>
                <Switch label="Enable notifications" checked={switchOn} onChange={setSwitchOn} />
              </Showcase>}
              {show("Radio group") && <Showcase id="radio-group" title="Radio group" tags="radio choice form" description="Show the options together when people need to compare them and choose just one." code={`import { RadioGroup } from "@akhil-vanga/design-system";\n\n<RadioGroup legend="Billing" name="billing" value={billing} onChange={setBilling}\n  options={[{ label: "Monthly", value: "monthly" }, { label: "Yearly", value: "yearly" }]} />`}>
                <RadioGroup legend="Billing cycle" name="catalog-billing" value={radio} onChange={setRadio} options={[{ label: "Monthly", value: "monthly" }, { label: "Yearly (save 20%)", value: "yearly" }]} />
              </Showcase>}
            </div>
          </section>

          <section id="feedback" hidden={!visibleSections.has("feedback")} className="scroll-mt-24">
            <SectionHeading title="Feedback" detail="Show what’s happening, whether an action worked and how to recover if it failed." />
            <div className="grid gap-4 md:grid-cols-2 min-[100rem]:grid-cols-3">
              {show("Alert") && <Showcase id="alert" title="Alert" tags="banner info error warning success" description="Keep important feedback near the task until it’s resolved. Say what happened and how to recover." code={`import { Alert } from "@akhil-vanga/design-system";\n\n<Alert tone="success" title="Changes saved">Your settings are up to date.</Alert>`}>
                <div className="w-full"><Alert tone="success" title="Changes saved">Your settings are up to date.</Alert></div>
              </Showcase>}
              {show("Toast") && <Showcase id="toast" title="Toast" tags="notification message" description="Briefly confirm a low-risk action, like copying a link. Keep errors that need a response visible in an alert." code={`import { Toast } from "@akhil-vanga/design-system";\n\n<Toast tone="success" title="Invite sent">Your teammate will receive an email shortly.</Toast>`}>
                {toastVisible ? <Toast title="Invite sent">Your teammate will receive an email shortly.</Toast> : <Button variant="secondary" onClick={() => setToastVisible(true)}>Show notification</Button>}
                {toastVisible && <Button size="sm" variant="ghost" onClick={() => setToastVisible(false)}>Dismiss</Button>}
              </Showcase>}
              {show("Progress ring") && <Showcase id="progress-ring" title="Progress ring" tags="progress circle ring" description="Show how much of a known total is complete. Pair the percentage with the count it represents." code={`import { ProgressRing } from "@akhil-vanga/design-system";\n\n<ProgressRing label="Tasks completed" value={4} max={6} />`}>
                <ProgressRing label="Tasks completed" value={4} max={6} />
              </Showcase>}
              {show("Progress") && <Showcase id="progress" title="Progress" tags="bar loading completion" description="Show how much of a task is complete when you can measure its progress." code={`import { Progress } from "@akhil-vanga/design-system";\n\n<Progress value={68} label="Upload progress" />`}>
                <div className="w-full"><div className="mb-2 flex justify-between text-[length:var(--type-size-caption)]"><span>Uploading assets</span><span>68%</span></div><Progress value={68} label="Upload progress" /></div>
              </Showcase>}
              {show("Skeleton") && <Showcase id="skeleton" title="Skeleton" tags="loading placeholder" description="Reserve space for content as it loads. The placeholder stops animating when people prefer reduced motion." code={`import { Skeleton } from "@akhil-vanga/design-system";\n\n<Skeleton width="70%" height="1.25rem" />`}>
                <div className="w-full space-y-2"><Skeleton width="60%" height="1rem" /><Skeleton height=".75rem" /><Skeleton width="82%" height=".75rem" /></div>
              </Showcase>}
              {show("Spinner") && <Showcase id="spinner" title="Spinner" tags="loading progress" description="Use when you can’t estimate progress. Label the spinner with the task that’s running." code={`import { Spinner } from "@akhil-vanga/design-system";\n\n<Spinner label="Loading results" />`}>
                <Spinner label="Loading results" /><span className="text-[length:var(--type-size-caption)] text-[var(--ink2)]">Loading results</span>
              </Showcase>}
              {show("Empty state") && <Showcase id="empty-state" title="Empty state" tags="no results" description="Explain why the view is empty and offer a useful next step, such as creating the first project." code={`import { EmptyState, Button } from "@akhil-vanga/design-system";\n\n<EmptyState title="No projects yet" description="Create a project to get started."\n  action={<Button>Create project</Button>} />`}>
                <div className="w-full"><EmptyState title="No projects yet" description="Create your first project to get started." action={<Button size="sm">Create project</Button>} /></div>
              </Showcase>}
            </div>
          </section>

          <section id="overlays" hidden={!visibleSections.has("overlays")} className="scroll-mt-24">
            <SectionHeading title="Overlays & disclosure" detail="Keep related information close to the action. Use a dialog when the person needs to make a decision before continuing." />
            <div className="grid gap-4 md:grid-cols-2 min-[100rem]:grid-cols-3">
              {show("Modal") && <Showcase id="modal" title="Modal dialog" tags="dialog modal overlay" description="Ask for one decision before the person continues. Escape closes the dialog and returns focus to the trigger." code={`import { Modal, Button } from "@akhil-vanga/design-system";\n\n<Modal open={open} onClose={() => setOpen(false)} title="Invite your team">\n  Add teammates to collaborate on this project.\n</Modal>`}>
                <Button onClick={() => setModalOpen(true)}>Open dialog</Button>
                <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Invite your team" actions={<><Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={() => setModalOpen(false)}>Send invite</Button></>}>
                  Add teammates to collaborate on this project.
                </Modal>
              </Showcase>}
              {show("Popover") && <Showcase id="popover" title="Popover" tags="popover popup context help" description="Show extra details beside the control that opened them. Custom triggers must forward their ref and props." code={`import { Button, Popover } from "@akhil-vanga/design-system";\n\n<Popover title="Project visibility" trigger={<Button>Visibility details</Button>}>\n  Only invited members can view this project.\n</Popover>`}>
                <Popover title="Project visibility" trigger={<Button variant="secondary">Visibility details</Button>}>Only invited members can view this project.</Popover>
              </Showcase>}
              {show("Drawer") && <Showcase id="drawer" title="Drawer" tags="drawer side panel overlay" description="Keep the page visible beside a longer task, like editing a record. Close the drawer to work on the page again." code={`import { Button, Drawer } from "@akhil-vanga/design-system";\n\n<Drawer title="Project details" trigger={<Button>Open details</Button>}>\n  Review your project information here.\n</Drawer>`}>
                <Drawer title="Project details" trigger={<Button variant="secondary">Open details</Button>}>Review your project information here.</Drawer>
              </Showcase>}
              {show("Command palette") && <Showcase id="command-palette" title="Command palette" tags="command palette search actions" description="Search and run a short list of actions with a keyboard or pointer." code={`import { Button, CommandPalette } from "@akhil-vanga/design-system";\n\n<CommandPalette trigger={<Button>Open commands</Button>} commands={[\n  { id: "new", label: "Create project", onSelect: createProject },\n]} />`}>
                <CommandPalette trigger={<Button variant="secondary">Open commands</Button>} commands={[
                  { id: "create", label: "Create project", onSelect: () => setLastCommand("Create project") },
                  { id: "invite", label: "Invite teammate", onSelect: () => setLastCommand("Invite teammate") },
                  { id: "settings", label: "Open settings", onSelect: () => setLastCommand("Open settings") },
                ]} />
                <span role="status">{lastCommand ? `Selected: ${lastCommand}` : "Choose a command to preview."}</span>
              </Showcase>}
              {show("Dropdown menu") && <Showcase id="dropdown-menu" title="Dropdown menu" tags="menu dropdown actions" description="Group less frequent actions in a menu. Choose an action, press Escape or click outside to close it." code={`import { DropdownMenu } from "@akhil-vanga/design-system";\n\n<DropdownMenu label="More actions" items={[\n  { label: "Duplicate", onSelect: duplicate },\n  { label: "Archive", onSelect: archive },\n]} />`}>
                <DropdownMenu label="More actions" items={[{ label: "Duplicate", onSelect: () => undefined }, { label: "Archive", onSelect: () => undefined }]} />
              </Showcase>}
              {show("Tooltip") && <Showcase id="tooltip" title="Tooltip" tags="hint hover" description="Show a short hint on hover or keyboard focus. Keep essential instructions visible. Custom triggers must forward their ref and props." code={`import { Tooltip, Button } from "@akhil-vanga/design-system";\n\n<Tooltip label="Save your changes">\n  <Button>Save</Button>\n</Tooltip>`}>
                <Tooltip label="Save your changes"><Button variant="secondary">Hover or focus me</Button></Tooltip>
              </Showcase>}
              {show("Accordion") && <Showcase id="accordion" title="Accordion" tags="disclosure collapse" description="Let people expand the sections they need. The native controls work even when JavaScript is unavailable." code={`import { Accordion } from "@akhil-vanga/design-system";\n\n<Accordion title="Can I theme the components?">\n  Yes. Override the --av-* CSS custom properties.\n</Accordion>`}>
                <div className="w-full"><Accordion title="Can I theme the components?" open>Yes. Override the --av-* CSS custom properties in your app.</Accordion></div>
              </Showcase>}
            </div>
          </section>

          <section id="navigation" hidden={!visibleSections.has("navigation")} className="scroll-mt-24">
            <SectionHeading title="Navigation" detail="Show people where they are and how to move between related views." />
            <div className="grid grid-cols-1 gap-4">
              {show("Tree view") && <Showcase id="tree-view" title="Tree view" tags="tree hierarchy folders navigation" description="Navigate a hierarchy with arrow keys, Home and End. Enter or Space selects an item." code={`import { TreeView } from "@akhil-vanga/design-system";\n\nconst items = [{ id: "folder", label: "Project", children: [{ id: "file", label: "Research" }] }];\n<TreeView label="Project files" items={items} onSelect={handleSelect} />`}>
                <div className="w-full"><TreeView label="Project files" defaultExpanded={["project"]} onSelect={(item) => setSelectedTreeItem(item.label)} items={[
                  { id: "project", label: "Project", children: [
                    { id: "research", label: "Research", children: [{ id: "interviews", label: "Interviews" }] },
                    { id: "designs", label: "Designs" },
                  ] },
                  { id: "archive", label: "Archive" },
                ]} /><p role="status">{selectedTreeItem ? `Selected: ${selectedTreeItem}` : "Choose a file."}</p></div>
              </Showcase>}
              {show("Tabs") && <Showcase id="tabs" title="Tabs" tags="tablist navigation" description="Switch between related views on the same page. Use the arrow keys to move between tabs." code={`import { Tabs } from "@akhil-vanga/design-system";\n\n<Tabs tabs={[\n  { label: "Overview", content: <p>Project overview</p> },\n  { label: "Activity", content: <p>Recent activity</p> },\n]} />`}>
                <div className="min-w-0 w-full"><Tabs tabs={[{ label: "Overview", content: <p className="text-[length:var(--type-size-caption)] text-[var(--ink2)]">Your workspace at a glance.</p> }, { label: "Activity", content: <p className="text-[length:var(--type-size-caption)] text-[var(--ink2)]">Recent team activity appears here.</p> }, { label: "Settings", content: <p className="text-[length:var(--type-size-caption)] text-[var(--ink2)]">Manage project preferences.</p> }]} /></div>
              </Showcase>}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {show("Breadcrumbs") && <Showcase id="breadcrumbs" title="Breadcrumbs" tags="navigation path" description="Show the path to the current page and link back to each parent page." code={`import { Breadcrumbs } from "@akhil-vanga/design-system";\n\n<Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Design System", href: "/design-system" }, { label: "Breadcrumbs" }]} />`}>
                  <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Design System", href: "/design-system" }, { label: "Breadcrumbs" }]} />
                </Showcase>}
                {show("Pagination") && <Showcase id="pagination" title="Pagination" tags="pages next previous" description="Split a long list into pages. Show the current page and let people move forward, back or directly to a page." code={`import { Pagination } from "@akhil-vanga/design-system";\n\n<Pagination page={page} pageCount={18} onPageChange={setPage} />`}>
                  <div className="w-full space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-[length:var(--type-size-caption)] text-[var(--ink2)]">Showing 21–30 of 184 items</span>
                      <Pagination page={page} pageCount={18} onPageChange={setPage} />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
                      <span className="text-[length:var(--type-size-caption)] text-[var(--ink3)]">Jump to page</span>
                      <TextField aria-label="Jump to page" label="Page number" type="number" min={1} max={18} value={page} onChange={(event) => setPage(Math.min(Math.max(Number(event.currentTarget.value) || 1, 1), 18))} />
                    </div>
                  </div>
                </Showcase>}
              </div>
            </div>
          </section>

          <section id="data" hidden={!visibleSections.has("data")} className="scroll-mt-24">
            <SectionHeading title="Data display" detail="Use a chart to compare values at a glance or a table to look up individual records." />
            <div className="space-y-4">
            {show("Action row") && <Showcase id="action-row" title="Action row" tags="select list row details" description="Let people select a record anywhere along its row. Keep secondary actions outside the button." code={`import { ActionRow } from "@akhil-vanga/design-system";\n\n<ActionRow selected={office === "Seattle"} onClick={() => setOffice("Seattle")}>Seattle</ActionRow>`}>
              <div role="group" aria-label="Select an office">
                {["Seattle", "Austin", "New York"].map(city => <ActionRow key={city} selected={office === city} onClick={() => setOffice(city)}>
                  {city}{office === city && <span className="ml-auto">Selected</span>}
                </ActionRow>)}
              </div>
            </Showcase>}
            {show("Line chart") && <Showcase id="line-chart" title="Line chart" tags="graph trend line time series" description="Show how a value changes over time. Select a point to check a day or open the table to compare all five." code={trendCode}>
              <TaskTrend />
            </Showcase>}
            {show("Bar chart") && <Showcase id="bar-chart" title="Bar chart" tags="chart graph data visualization bars" description="Compare non-negative values with horizontal bars. The same data is available in a table for screen readers." code={`import { BarChart } from "@akhil-vanga/design-system";\n\n<BarChart title="Research activities" data={[\n  { label: "Interviews", value: 12 },\n  { label: "Surveys", value: 8 },\n]} />`}>
              <BarChart title="Research activities" data={[{ label: "Interviews", value: 12 }, { label: "Surveys", value: 8 }, { label: "Workshops", value: 4 }]} />
            </Showcase>}
            {show("Data table") && <Showcase id="data-table" title="Data table" tags="table rows columns data grid filter sort search pagination responsive sticky" description="The ID stays visible as you scroll across 15 columns. Select Role, then Status to sort within each role. Select a header again to reverse its order." code={`import { Badge, DataTable, type DataTableColumn } from "@akhil-vanga/design-system";\n\ntype Member = { id: number; name: string; role: string; status: string };\nconst columns: DataTableColumn<Member>[] = [\n  { key: "id", header: "ID", compact: true, align: "center" },\n  { key: "name", header: "Member" },\n  { key: "role", header: "Role", filterOptions: roleOptions },\n  { key: "status", header: "Status", compact: true, filterOptions: statusOptions,\n    render: (value) => <Badge>{String(value)}</Badge> },\n];\n<DataTable caption="Team members" columns={columns} rows={members}\n  columnsToggleable={false} pageSizeOptions={[10, 25, 50, 100]} initialPageSize={10} />`}>
              <div className="mx-auto w-full max-w-[100rem]">
                <DataTable
                  caption="Demo project team members"
                  searchPlaceholder="Search people, roles, status…"
                  pageSizeOptions={[10, 25, 50, 100]}
                  initialPageSize={10}
                  columnsToggleable={false}
                  columns={tableColumns}
                  rows={tablePeople}
                />
              </div>
            </Showcase>}
            </div>
          </section>

          <section id="layout" hidden={!visibleSections.has("layout")} className="scroll-mt-24">
            <SectionHeading title="Layout primitives" detail="Use a grid for rows and columns or a stack for a single column of related items." />
            <div className="grid gap-4 md:grid-cols-2 min-[100rem]:grid-cols-3">
              {show("Card") && <Showcase id="card" title="Card" tags="surface panel" description="Group information about one item, such as a project and its latest activity." code={`import { Card } from "@akhil-vanga/design-system";\n\n<Card><div className="av-card__body">Reusable content surface</div></Card>`}>
                <div className="w-full"><Card><div className="av-card__body"><p className="font-semibold">Project overview</p><p className="mt-1 text-[length:var(--type-size-caption)] text-[var(--ink3)]">Updated just now · 4 collaborators</p></div></Card></div>
              </Showcase>}
              {show("Grid") && <Showcase id="grid" title="Grid" tags="layout columns responsive" description="Arrange items in columns that can adjust to the available space." code={`import { Grid, Card } from "@akhil-vanga/design-system";\n\n<Grid columns="repeat(auto-fit, minmax(min(100%, 8rem), 1fr))" gap="1rem">\n  <Card>One</Card><Card>Two</Card><Card>Three</Card>\n</Grid>`}>
                <div className="w-full"><Grid columns="repeat(auto-fit, minmax(min(100%, 8rem), 1fr))" gap=".5rem"><Card><div className="av-card__body text-center text-[length:var(--type-size-caption)]">One</div></Card><Card><div className="av-card__body text-center text-[length:var(--type-size-caption)]">Two</div></Card><Card><div className="av-card__body text-center text-[length:var(--type-size-caption)]">Three</div></Card></Grid></div>
              </Showcase>}
              {show("Stack") && <Showcase id="stack" title="Stack" tags="layout vertical spacing" description="Arrange content vertically with a consistent, adjustable gap." code={`import { Stack, Button } from "@akhil-vanga/design-system";\n\n<Stack gap="0.75rem">\n  <p>Keep related content together.</p>\n  <Button>Continue</Button>\n</Stack>`}>
                <div className="w-full"><Stack gap=".5rem"><span className="text-[length:var(--type-size-caption)] text-[var(--ink2)]">Consistent vertical rhythm</span><Button size="sm">Continue</Button></Stack></div>
              </Showcase>}
            </div>
          </section>

          <section id="getting-started" hidden={!!normalizedQuery} className="scroll-mt-24 border-t border-[var(--border)] pt-8">
            <h2 className="text-3xl text-[var(--black)]">Get started</h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink2)]">
              Build the package from the <a className="text-[var(--accent)] underline" href="https://github.com/evacteteam-design/Portfolio/tree/main/packages/design-system">design system source</a>, then add it to a project with React and React DOM 18 or newer.
            </p>
            <ol className="mt-6 grid gap-4 xl:grid-cols-2">
              <li className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--av-color-canvas)] p-5">
                <h3 className="text-lg font-semibold text-[var(--ink)]">1. Build the package</h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--ink2)]">
                  Clone the repository and run these commands from its root.
                </p>
                <SetupSnippet label="Build commands" code={`npm install\nnpm run build:design-system\nnpm pack --workspace=@akhil-vanga/design-system`} />
              </li>
              <li className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--av-color-canvas)] p-5">
                <h3 className="text-lg font-semibold text-[var(--ink)]">2. Install the archive</h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--ink2)]">
                  Copy the generated archive into your project, then install it. The filename depends on the package version.
                </p>
                <SetupSnippet label="Install command" code={`npm install ./akhil-vanga-design-system-0.1.0.tgz`} />
              </li>
              <li className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--av-color-canvas)] p-5 xl:col-start-2 xl:row-span-2 xl:row-start-1">
                <h3 className="text-lg font-semibold text-[var(--ink)]">3. Import and use</h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--ink2)]">
                  Import the stylesheet once and wrap your components in <code>av-root</code>.
                </p>
                <SetupSnippet label="React example" code={`import "@akhil-vanga/design-system/styles.css";\nimport { Button } from "@akhil-vanga/design-system";\n\nexport function App() {\n  return (\n    <div className="av-root">\n      <Button>Get started</Button>\n    </div>\n  );\n}`} />
              </li>
            </ol>
            <p className="mt-4 text-[length:var(--type-size-caption)] leading-relaxed text-[var(--ink2)]">
              To match your product’s theme, override the CSS variables shown in Foundations.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

function SectionHeading({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="mb-5">
      <h2 className="text-3xl text-[var(--black)]">{title}</h2>
      <p className="mt-2 text-[length:var(--type-size-caption)] text-[var(--ink2)]">{detail}</p>
    </div>
  );
}
