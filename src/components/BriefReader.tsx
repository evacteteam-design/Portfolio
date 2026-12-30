import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, Copy, Download, LayoutPanelTop, ListChecks, Users, PanelsTopLeft, ClipboardCheck, FileText, Workflow, Route } from "lucide-react";
import { DropdownMenu, SelectControl, SegmentedControl } from "@akhil-vanga/design-system";
import { PlanEditor, type PlanProps } from "./PlanEditor";
import { InteractiveScreens } from "./InteractiveScreens";
import { remapScreens } from "@/lib/prototype-trace";
import { SystemDiagram, TransferList } from "./SystemDiagram";
import { systemExamples } from "@/lib/system-guide";
import { workspaceExamples } from "@/lib/workspace-examples";
import { briefFile, planFilename, toMarkdown } from "@/lib/brief-presentation";
import type {
  AdviceStep, UXArchitectureResponse, UserPersona,
} from "@/types/ux-architect";
import styles from "./brief-reader.module.css";

const formatStep = (index: number) => String(index + 1).padStart(2, "0");

function Audience({ persona }: { persona: UserPersona }) {
  return (
    <details className={styles.person}>
      <summary>{persona.archetype}<ChevronDown size={18} aria-hidden="true" /></summary>
      <p>{persona.context}</p>
      <ul className={styles.points}>
        <li><strong>Goal</strong> {persona.primaryGoal}</li>
        <li><strong>What gets in the way</strong> {persona.coreFrustration}</li>
        <li><strong>Current habits</strong> {persona.keyBehavior}</li>
        <li><strong>Familiarity with the tools</strong> {persona.techComfort}</li>
      </ul>
    </details>
  );
}

// Reserve numbering for sequences. Scope, success measures and checks are independent bullets.
function Items({ items }: { items: AdviceStep[] }) {
  return <ul className={styles.points}>
    {items.map(item => <li key={item.title}>
      <strong>{item.title}</strong>
      <p>{item.detail}</p>
    </li>)}
  </ul>;
}

function Points({ items }: { items: string[] }) {
  return <ul className={styles.points}>{items.map(line => <li key={line}>{line}</li>)}</ul>;
}

type PlanData = { data: UXArchitectureResponse };

function Overview({ data, goTo }: PlanData & { goTo: (section: SectionName) => void }) {
  const { decision, quickAnswer, scope } = data;
  const trial = data.platform === "No new software";
  return (
    <div className={styles.overview}>
      <p className={styles.answer}>{quickAnswer.answer}</p>
      <div className={styles.priorities}>
        <section>
          <h4>{trial ? "In the first trial" : "In the first release"}</h4>
          <Points items={scope.now.map(item => item.title)} />
          <button type="button" className={styles.editLink} onClick={() => goTo("Scope")}>
            Review scope <ArrowRight size={16} aria-hidden="true" />
          </button>
        </section>
        <section className={styles.divided}>
          <h4>Next step</h4>
          <p>{quickAnswer.steps[0].detail}</p>
          <button type="button" className={styles.editLink} onClick={() => goTo(trial ? "Process" : data.system ? "System design" : "Prototype")}>
            {trial ? "See the trial steps" : data.system ? "Explore the system" : "Try the prototype"} <ArrowRight size={16} aria-hidden="true" />
          </button>
          {data.system && data.wireframes.length > 0 && <button type="button" className={styles.editLink} onClick={() => goTo("Prototype")}>
            Try the prototype <ArrowRight size={16} aria-hidden="true" />
          </button>}
        </section>
      </div>
      <dl className={styles.rationale}>
        <div><dt>Problem</dt><dd>{decision.problem}</dd></div>
        <div><dt>Goal</dt><dd>{decision.objective}</dd></div>
        <div><dt>Trade-off</dt><dd>{decision.tradeoff}</dd></div>
        <div><dt>Another option</dt><dd>{decision.alternative}</dd></div>
      </dl>
    </div>
  );
}

function Scope({ data }: PlanData) {
  return <>
    <div className={styles.split}>
      <section>
        <h4>{data.platform === "No new software" ? "Include in the trial" : "Include in the first release"}</h4>
        <Items items={data.scope.now} />
      </section>
      <section>
        <h4>What can wait</h4>
        {data.scope.later.length ? <Items items={data.scope.later} /> : <p>Nothing has been set aside yet.</p>}
      </section>
    </div>
    <section className={styles.divided}>
      <h4>Confirm before you start</h4>
      <Points items={data.scope.dependencies} />
    </section>
  </>;
}

function Experience({ data, onPreview }: PlanData & { onPreview: () => void }) {
  const [view, setView] = useState<"compare" | "today" | "proposed">("compare");
  const primary = data.personas[0];
  return <>
    <div className={styles.journeyTools}>
      <p className={styles.goal}><strong>{primary.archetype}</strong>{primary.primaryGoal}</p>
      <div className={styles.modes} role="group" aria-label="Journey view">
        {([["compare", "Compare"], ["today", "Today"], ["proposed", "Proposed"]] as const).map(([value, label]) =>
          <button key={value} type="button" aria-pressed={view === value} onClick={() => setView(value)}>{label}</button>)}
      </div>
    </div>
    <ol className={styles.journey} aria-label="User journey" data-view={view}>
      {data.journey.map((stage, index) => (
        <li key={stage.stageName}>
          <div className={styles.stage}>
            <span aria-hidden="true">{formatStep(index)}</span>
            <div><h4>{stage.stageName}</h4><p>{stage.actor ?? primary.archetype}</p></div>
          </div>
          {view !== "proposed" && <div>
            <h5>Today</h5>
            <p>{stage.userAction}</p>
            <p className={styles.friction}>{stage.friction}</p>
          </div>}
          {view !== "today" && <div>
            <h5>Proposed</h5>
            <p>{stage.uxOpportunity}</p>
            {stage.handoff && <p className={styles.handoff}><ArrowRight size={17} aria-hidden="true" />{stage.handoff}</p>}
          </div>}
        </li>
      ))}
    </ol>
    <div className={styles.journeyEnd}>
      <p><strong>How to test this</strong> {data.validation.experiment}</p>
      <button className={styles.editLink} type="button" onClick={onPreview}>
        {data.platform === "No new software" ? "See the trial steps" : "Try the prototype"} <ArrowRight size={17} aria-hidden="true" />
      </button>
    </div>
    <section className={styles.divided}>
      <h4>Who to talk to</h4>
      {data.personas.map(persona => <Audience key={persona.archetype} persona={persona} />)}
    </section>
  </>;
}

function Trial({ data }: PlanData) {
  const { validation, quickAnswer } = data;
  return (
    <div className={styles.split}>
      <section>
        <h4>Steps to take</h4>
        <ol className={styles.steps}>
          {quickAnswer.steps.map((step, index) => (
            <li key={step.title}>
              <span aria-hidden="true">{formatStep(index)}</span>
              <div><strong>{step.title}</strong><p>{step.detail}</p></div>
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h4>How to decide whether to proceed</h4>
        <ul className={styles.points}>
          <li><strong>Assumption</strong><p>{validation.assumption}</p></li>
          <li><strong>Test</strong><p>{validation.experiment}</p></li>
          <li><strong>Decision</strong><p>{validation.decision}</p></li>
        </ul>
      </section>
    </div>
  );
}

function Delivery({ data }: PlanData) {
  const { delivery, platform } = data;
  return <>
    {platform !== "No new software" && <details className={styles.testPlan} open>
      <summary>How to test the idea <ChevronDown size={18} aria-hidden="true" /></summary>
      <Trial data={data} />
    </details>}
    <div className={styles.split}>
      <section>
        <h4>What needs to work</h4>
        {delivery.stories.map(({ story, criteria }) => <article key={story} className={styles.story}>
          <h5>{story}</h5>
          <Points items={criteria} />
        </article>)}
      </section>
      <div>
        <section>
          <h4>How to measure success</h4>
          <Items items={delivery.metrics} />
        </section>
        <section className={styles.divided}><h4>Risks and how to handle them</h4><Points items={delivery.risks} /></section>
      </div>
    </div>
  </>;
}

function ExportToolbar({ data }: { data: UXArchitectureResponse }) {
  const [status, setStatus] = useState<"copied" | "failed" | "downloadFailed" | null>(null);
  useEffect(() => {
    if (status !== "copied") return;
    const timer = window.setTimeout(() => setStatus(null), 2400);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(toMarkdown(data));
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  const [busy, setBusy] = useState(false);
  async function download(format: "md" | "json" | "pdf") {
    try {
      if (format === "pdf") setBusy(true);
      const { name, blob } = format === "pdf"
        ? { name: planFilename(data) + ".pdf", blob: await (await import("@/lib/plan-pdf")).planPDF(data) }
        : briefFile(data, format);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
      link.click();
      setStatus(null);
    } catch {
      setStatus("downloadFailed");
    } finally {
      if (format === "pdf") setBusy(false);
    }
  }

  const CopyIcon = status === "copied" ? Check : Copy;
  return (
    <div className={styles.exports} role="group" aria-label="Export the full plan">
      <div className={styles.exportMenu}>
        <DropdownMenu label={busy ? "Saving…" : status === "copied" ? "Copied" : "Export"} items={[
          { label: "Copy as Markdown", onSelect: copy },
          { label: "Download PDF", onSelect: () => { if (!busy) void download("pdf"); } },
          { label: "Download Markdown", onSelect: () => download("md") },
          { label: "Download JSON", onSelect: () => download("json") },
        ]} />
      </div>
      <button type="button" aria-label="Copy Markdown plan" onClick={copy}>
        <CopyIcon aria-hidden="true" /> <span aria-live="polite">{status === "copied" ? "Copied" : "Copy"}</span>
      </button>
      <button type="button" aria-label="Download Markdown (.md)" onClick={() => download("md")}>
        <Download aria-hidden="true" /> Markdown
      </button>
      <button type="button" aria-label="Download PDF" onClick={() => download("pdf")} disabled={busy}>
        <FileText aria-hidden="true" /> {busy ? "Saving…" : "PDF"}
      </button>
      <button type="button" aria-label="Download JSON (.json)" onClick={() => download("json")}>
        <Download aria-hidden="true" /> JSON
      </button>
      {status === "failed" && <p role="alert">Clipboard access is blocked. Download the Markdown file instead.</p>}
      {status === "downloadFailed" && <p role="alert">Download unavailable. Use Copy to save the plan as text.</p>}
    </div>
  );
}

const planSections = (trial: boolean, systemOnly: boolean, both: boolean) => [
  { name: "Overview", title: "What to try first", Icon: LayoutPanelTop },
  { name: "Scope", title: "Priorities", Icon: ListChecks },
  systemOnly ? { name: "System design", title: "", Icon: Workflow } as const :
    { name: "Experience", title: "The user journey", Icon: Users } as const,
  systemOnly ? { name: "Data flow", title: "Follow one request", Icon: Route } as const :
    { name: trial ? "Process" : both ? "Design" : "Prototype", title: "How to run the trial", Icon: PanelsTopLeft } as const,
  { name: "Delivery", title: "Checks and measures", Icon: ClipboardCheck },
] as const;

type SectionName = ReturnType<typeof planSections>[number]["name"];

function BriefSections({ data, onChange, example, initialSection }: PlanProps & { example: number; initialSection: SectionName }) {
  const { platform } = data;
  const id = useId();
  const strip = useRef<HTMLDivElement>(null);
  const panels = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const trial = platform === "No new software";
  const systemOnly = platform === "System design";
  const both = !!data.system && !systemOnly;
  const sections = planSections(trial, systemOnly, both);
  const [design, setDesign] = useState("Prototype");
  const [trace, setTrace] = useState<{ step?: number; visit: number; label?: string }>();
  const trigger = useRef<HTMLButtonElement | null>(null);
  function showTransfer(step: number | undefined, label: string, origin: HTMLButtonElement) {
    trigger.current = origin;
    setTrace(previous => ({step, label, visit: (previous?.visit ?? 0) + 1}));
    setDesign("System design");
  }
  function resumePrototype() {
    setDesign("Prototype");
    requestAnimationFrame(() => {
      const button = trigger.current;
      if (!button?.isConnected) return;
      button.focus({preventScroll:true});
      button.scrollIntoView({block:"center",behavior:"instant"});
    });
  }
  const [active, setActive] = useState(() => Math.max(0, sections.findIndex(section => section.name === initialSection)));

  function goTo(target: SectionName) {
    if (target === "Prototype" || target === "System design") {
      setDesign(target);
      setTrace(undefined);
      if (both) target = "Design";
    }
    focusTab(sections.findIndex(s => s.name === target));
  }
  function focusTab(index: number) {
    buttons.current[index]?.focus({ preventScroll: true });
    setActive(index);
  }

  useLayoutEffect(() => {
    // If the strip was pinned while reading a long section, start the new one
    // directly under it. When the title is visible, leave the page exactly where it is.
    const bar = strip.current;
    const body = panels.current;
    if (!bar || !body) return;
    const offset = body.getBoundingClientRect().top - bar.getBoundingClientRect().bottom;
    if (offset < -1) window.scrollBy({ top: offset, behavior: "instant" });
  }, [active]);

  return (
    <div className={styles.sections}>
      <div className={styles.tabBar} role="tablist" aria-label="Plan sections" ref={strip}>
        {sections.map(({ name, Icon }, index) => (
          <button
            key={name} ref={node => { buttons.current[index] = node; }}
            id={`${id}-tab-${index}`} type="button" role="tab"
            aria-selected={index === active} aria-controls={`${id}-panel-${index}`}
            tabIndex={index === active ? 0 : -1}
            onClick={() => setActive(index)}
            onKeyDown={event => {
              const count = sections.length;
              const next = {
                ArrowLeft: (index + count - 1) % count,
                ArrowRight: (index + 1) % count,
                Home: 0, End: count - 1,
              }[event.key];
              if (next === undefined) return;
              event.preventDefault();
              focusTab(next);
            }}
          >
            <Icon aria-hidden="true" />
            {name === "System design" || name === "Experience" || name === "Data flow" ? <>
                <span className={styles.fullLabel}>{name}</span>
                <span className={styles.shortLabel}>{name === "System design" ? "System" : name === "Data flow" ? "Flow" : "Journey"}</span>
              </> : name}
          </button>
        ))}
      </div>
      <div className={styles.panels} ref={panels}>
        {sections.map(({ name: section, title }, index) => {
          return (
            <div key={section} role="tabpanel" id={`${id}-panel-${index}`} aria-labelledby={`${id}-tab-${index}`}
              hidden={active !== index} tabIndex={0} className={styles.panel}>
              {title && !["Prototype", "Design"].includes(section) && (
                <div className={styles.sectionTitle}>
                  <h3>{title}</h3>
                  {active === index && section !== "Data flow" && <PlanEditor section={section} data={data} onChange={onChange} />}
                </div>
              )}
              {section === "Overview" && <Overview data={data} goTo={goTo} />}
              {section === "Scope" && <Scope data={data} />}
              {section === "Experience" && <Experience data={data} onPreview={() => goTo(trial ? "Process" : "Prototype")} />}
              {section === "Process" && <Trial data={data} />}
              {section === "Data flow" && data.system && <TransferList system={data.system} open={step=>{
                setTrace(previous=>({step,visit:(previous?.visit ?? 0)+1})); focusTab(2);
              }} />}
              {section === "Design" && <div className={styles.designMode}>
                <SegmentedControl label="Design view" options={["Prototype","System design"]} value={design}
                  onChange={view => { setTrace(undefined); setDesign(view); }}/>
              </div>}
              {(section === "System design" || section === "Design") && data.system &&
                <div hidden={both && design !== "System design"}>
                  <SystemDiagram key={example + "-" + String(trace?.visit)} system={data.system}
                    visible={active===index && (!both || design==="System design")}
                    initialStep={trace?.step}
                    returnTo={both && trace?.label ? {label:trace.label, open:resumePrototype} : undefined}
                    onChange={system=>onChange({...data,system,wireframes:remapScreens(data.wireframes,data.system!,system)})} />
                </div>}
              {(section === "Prototype" || section === "Design") && !systemOnly && !trial &&
                <div hidden={both && design !== "Prototype"}>
                  <InteractiveScreens key={example} screens={data.wireframes} platform={platform}
                    system={data.system} showTransfer={both ? showTransfer : undefined}
                    onUpdate={wireframes => onChange({ ...data, wireframes })} />
                </div>}
              {section === "Delivery" && <Delivery data={data} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function BriefReader({ data, onChange, sample, sampleHint, onBack, onNew, onToggle, example, onExample }: PlanProps & {
  example: number;
  onExample: (index: number) => void;
  onToggle: () => void;
  onNew: () => void;
  sample: boolean;
  sampleHint?: string;
  onBack: () => void;
}) {
  const updates = data.platform !== "No new software";
  return (
    <article className={styles.reader} aria-labelledby="brief-title">
      <div className={styles.tools}>
        <button className={styles.back} type="button" onClick={onBack}>
          <ArrowLeft aria-hidden="true" /> {sample ? "Close sample" : "Back to problem"}
        </button>
        {!sample && <button type="button" onClick={onNew}>New plan</button>}
        <ExportToolbar data={data} />
      </div>
      <header className={styles.heading}>
        <div aria-live={sample ? "polite" : "off"}>
          <h2 id="brief-title" tabIndex={-1}>{data.projectTitle}</h2>
          <p>{data.valueProposition}</p>
        </div>
        {sample && <div className={styles.examples}>
          <SelectControl aria-label="Sample problem" value={String(example)} onChange={e => onExample(Number(e.target.value))}>
            <option value="0">Refund tracking</option>
            <option value="1">IT laptop requests</option>
            <option value="2">Studio booking</option>
            {workspaceExamples.map((e, i) => <option key={e.layout} value={i + 3}>{e.name}</option>)}
            {systemExamples.map((e,i)=><option key={e.hash} value={i + 3 + workspaceExamples.length}>{e.name}</option>)}
          </SelectControl>
        {example === 0 && <div className={styles.constraint} role="group" aria-label="Can the bank provide reliable updates?">
          <span>Bank updates available?</span>
          <div>
            {[true, false].map(available => (
              <button key={String(available)} type="button" aria-pressed={available === updates}
                onClick={() => { if (available !== updates) onToggle(); }}>
                {available ? "Yes" : "No"}
              </button>
            ))}
          </div>
        </div>}
        </div>}
        <div className={styles.meta}>
          <strong>{data.platform === "Web SaaS" ? "Web app" : data.platform}</strong>
          <span>{sample && sampleHint ? sampleHint : data.researchNote}</span>
        </div>
      </header>
      <BriefSections key={example} data={data} onChange={onChange} example={example}
        initialSection={sample && example >= 1 ? data.system ? data.wireframes.length ? "Design" : "System design" : "Prototype" : "Overview"} />
    </article>
  );
}
