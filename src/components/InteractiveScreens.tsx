import { useId, useRef, useState, useMemo } from "react";
import {
  ActionRow, SearchField, SegmentedControl, Alert, Badge, BarChart, Button, Checkbox, DateField, SelectField, TextArea, TextField,
} from "@akhil-vanga/design-system";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronRight, LockKeyhole, RotateCcw, Maximize2, Minimize2, NotebookText } from "lucide-react";
import { upgradeTaskPlan, workspaceFor } from "@/lib/prototype-workspace";
import { PrototypeWorkspace } from "./PrototypeWorkspace";
import { checkStep, fieldKey, inputKind, matchesItem, prototypeFlow, recap, releaseSlot, slotUnavailable, takeSlot, updateAnswer, withConflict, type Answers, type TakenSlot } from "@/lib/prototype";
import { UX_COUNTS, type UXPlatform, type WireframeBlock, type WireframeScreen } from "@/types/ux-architect";
import { ScreenEditor } from "./ScreenEditor";
import { PrototypeSelection } from "./PrototypeSelection";
import styles from "./interactive-screens.module.css";

type Props = {
  screens: WireframeScreen[];
  platform: UXPlatform;
  onUpdate: (screens: WireframeScreen[]) => void;
};

function Records({ block, answer, onChange, query, status, clear, unavailable }: {
  block: WireframeBlock;
  answer: string;
  onChange: (value: string) => void;
  query: string;
  status: string;
  clear: () => void;
  unavailable?: string;
}) {
  const pick = inputKind(block) === "pick";
  const rows = (block.items ?? []).map((item, index) => ({ ...item, id: String(index) }))
    .filter(item => matchesItem(item, query, status));
  return <div role="group" aria-label={block.label}>
    <h5>{block.label}</h5>
    {!rows.length && <div role="status" className={styles.empty}>No matches. <Button type="button" variant="ghost" onClick={clear}>Clear filters</Button></div>}
    <div className={block.type === "card-grid" ? styles.cards : styles.rows}>
      {rows.map(item => {
        const selected = item.id === answer;
        const content = <>
          {pick && <span className={styles.tick} aria-hidden="true">{selected && <Check size={14} />}</span>}
          <span className={styles.rowLabel}><strong>{item.label}</strong>{item.detail && <span>{item.detail}</span>}{item.amount != null && <span>{item.amount}</span>}</span>
          {item.status && <Badge tone={item.blockedReason && block.control !== "inspect" ? "warning" : selected ? "brand" : "neutral"}>{item.status}</Badge>}
        </>;
        return pick ? <ActionRow key={item.id} data-record="" selected={selected} disabled={unavailable === item.id} className={styles.record}
          onClick={() => onChange(selected ? "" : item.id)}>{content}</ActionRow>
          : <div key={item.id} className={styles.record}>{content}</div>;
      })}
    </div>
  </div>;
}

function Chat({ block }: { block: WireframeBlock }) {
  const [messages, setMessages] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  function send() {
    if (!draft.trim()) return;
    setMessages([...messages, draft.trim()]);
    setDraft("");
  }
  return <div className={styles.chat}>
    {block.items?.map((line, index) => <p key={index}><strong>{line.label}</strong> {line.detail}</p>)}
    <div role="log" aria-label="Demo messages">{messages.map((message, i) => <p key={i}><strong>You</strong> {message}</p>)}</div>
    <TextField label={block.label} value={draft} maxLength={280} onChange={e => setDraft(e.target.value)}
      onKeyDown={e => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} />
    <Button type="button" variant="secondary" disabled={!draft.trim()} onClick={send}>Send message</Button>
  </div>;
}

function Summary({ entries }: { entries: ReturnType<typeof recap> }) {
  if (!entries.length) return null;
  return <dl className={styles.summary}>
    {entries.map(entry => <div key={entry.id}><dt>{entry.label}</dt><dd>{entry.value}</dd></div>)}
  </dl>;
}

function Playground({ screens, platform, onUpdate, initial, onRestart, nextReference, expanded, toggle }: Props & {
  expanded: boolean;
  toggle: () => void;
  initial: number;
  nextReference: () => string;
  onRestart: (step: number) => void;
}) {
  const [step, setStep] = useState(initial);
  const [reached, setReached] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [views, setViews] = useState<Record<number, { query: string; filter: string }>>({});
  const { query = "", filter = "" } = views[step] ?? {};
  const [taken, setTaken] = useState<TakenSlot | null>(null);
  const [loseSlot, setLoseSlot] = useState(false);
  const [reference, setReference] = useState("");
  const flow = prototypeFlow(screens);
  const preview = withConflict(screens, flow, answers, taken);
  const [failNext, setFailNext] = useState(false);
  const [failed, setFailed] = useState(false);
  const [finished, setFinished] = useState(false);
  const [notes, setNotes] = useState(false);
  const workspace = workspaceFor(screens);
  const frame = useRef<HTMLDivElement>(null);
  const hint = useId();
  const screen = preview[step];
  const last = step === screens.length - 1;
  const returning = last && flow.target !== null;
  const lookup = flow.target === step && flow.list;
  const lostHere = preview !== screens && flow.slot?.step === step;
  const simulateConflict = last && flow.slot && preview === screens &&
    flow.slot.block.items!.filter(item => !item.blockedReason).length > 1;
  const rows = screen.blocks.filter(b => ["pick", "read"].includes(inputKind(b)));
  const statuses = [...new Set(rows.flatMap(b => b.items?.map(item => item.status).filter(Boolean) ?? []))];
  const action = screen.blocks.find(b => b.type === "cta")?.label ?? (last ? "Finish" : "Continue");
  const title = screen.blocks.find(b => b.type === "header")?.label ?? screen.screenName;
  const incomplete = step > reached ? reached : -1;
  const issue = incomplete >= 0 ? "Complete “" + screens[incomplete].screenName + "” first." : lostHere && taken && !answers[taken.key] ? "Choose a different available option." : checkStep(preview, step, answers)
    || (lookup && !answers[lookup.key] ? "Select an item to continue." : "")
    || (flow.slot?.step === step && !answers[flow.slot.key] ? "Choose an available option." : "");
  const previous = recap(screens, answers, finished ? screens.length : step);

  function reveal(restore: boolean) {
    const panel = frame.current;
    if (!panel) return;
    if (restore) {
      const selected = panel.querySelector<HTMLButtonElement>('[data-record][aria-pressed="true"]');
      if (selected) {
        selected.focus({ preventScroll: true });
        // Keep the query and the focused row visible together on small screens.
        const top = parseFloat(getComputedStyle(panel).scrollMarginTop);
        const fits = selected.getBoundingClientRect().bottom - panel.getBoundingClientRect().top < window.innerHeight - top - 32;
        if (fits && panel.getBoundingClientRect().top < top) panel.scrollIntoView({ block: "start", behavior: "instant" });
        else selected.scrollIntoView({ block: "nearest", behavior: "instant" });
        return;
      }
    }
    panel.focus({ preventScroll: true });
    const top = panel.getBoundingClientRect().top;
    if (top < parseFloat(getComputedStyle(panel).scrollMarginTop) || top > window.innerHeight * .45)
      panel.scrollIntoView({ block: "start", behavior: "instant" });
  }

  function go(index: number) {
    const restore = index < step;
    setStep(index);
    setFinished(false);
    setFailed(false);
    setFailNext(false);
    setLoseSlot(false);
    requestAnimationFrame(() => reveal(restore));
  }

  function submit() {
    if (issue) return;
    const conflict = loseSlot && simulateConflict ? takeSlot(flow, answers) : null;
    if (conflict && flow.slot) {
      const slotStep = flow.slot.step;
      setTaken(conflict);
      setAnswers(releaseSlot(screens, answers, conflict));
      setViews(prev => ({ ...prev, [slotStep]: { query: "", filter: "" } }));
      setReached(slotStep);
      go(slotStep);
      requestAnimationFrame(() => frame.current?.querySelector<HTMLElement>("[data-conflict]")?.focus());
    } else if (failNext) {
      setFailNext(false);
      setFailed(true);
    } else if (!last) {
      setReached(Math.max(reached, step + 1));
      go(step + 1);
    } else if (flow.target !== null) {
      go(flow.target);
    } else {
      if (flow.booking) setReference(nextReference());
      setFinished(true);
      setFailed(false);
      requestAnimationFrame(() => reveal(false));
    }
  }

  function filterRows(text: string, status: string) {
    setViews(prev => ({ ...prev, [step]: { query: text, filter: status } }));
    let next = answers;
    screen.blocks.forEach((block, index) => {
      const key = fieldKey(step, index);
      const item = block.items?.[Number(next[key] || NaN)];
      if (inputKind(block) === "pick" && item && !matchesItem(item, text, status)) next = updateAnswer(next, screen, step, index, "");
    });
    if (next !== answers) {
      setReached(Math.min(reached, step));
      setAnswers(next);
    }
  }

  function renderBlock(block: WireframeBlock, index: number) {
    const { type, label, items = [] } = block;
    if (type === "header" || type === "cta") return null;
    const key = fieldKey(step, index);
    const value = answers[key] ?? "";
    const unavailable = lostHere && taken?.key === key ? taken.value : undefined;
    const change = (next: string) => {
      setReached(Math.min(reached, step));
      setFailed(false);
      setAnswers(prev => {
        const updated = updateAnswer(prev, screen, step, index, next, unavailable !== undefined ? screens : undefined);
        // A date change can bring back a previously lost slot.
        return taken && updated[taken.key] === taken.value && slotUnavailable(flow, updated, taken)
          ? releaseSlot(screens, updated, taken) : updated;
      });
    };
    const kind = inputKind(block);
    const caption = label + (block.required ? "" : " (optional)");
    switch (kind) {
      case "date": return <DateField label={caption} value={value} onChange={change} required={block.required} />;
      case "check":
      case "choice": return <PrototypeSelection block={block} value={value} onChange={change} unavailable={unavailable} />;
      case "number":
      case "text": return <TextField label={caption} type={kind} step={kind === "number" ? "any" : undefined}
        value={value} required={block.required} onChange={e => change(e.target.value)} maxLength={120} />;
      case "note": return <TextArea label={caption} value={value} required={block.required}
        onChange={e => change(e.target.value)} rows={3} maxLength={360} />;
      case "chat": return <Chat block={block} />;
      case "search": if (rows.length) return <SearchField label={label} value={query}
        onChange={value => filterRows(value, filter)} />; break;
      case "tabs": if (statuses.length) {
        const all = statuses.includes("All") ? "All statuses" : "All";
        return <SegmentedControl label={label} options={[all, ...statuses]} value={filter || all}
          onChange={next => filterRows(query, next === all ? "" : next)} />;
      } break;
      case "read":
      case "pick": return <Records {...{ block, query, unavailable }} answer={value} onChange={change} status={filter} clear={() => filterRows("", "")} />;
      case "chart": {
        const data = items.filter(item => item.amount != null || item.detail.trim() && Number.isFinite(Number(item.detail)) && Number(item.detail) >= 0)
          .map(item => ({ label: item.label, value: item.amount ?? Number(item.detail) }));
        if (data.length && data.length === items.length) return <BarChart title={label} data={data} />;
        break;
      }
      case "metric": if (items.length) return <dl className={styles.metrics}>
        {items.map((item, i) => <div key={i}><dt>{item.label}</dt><dd>{item.detail}</dd></div>)}
      </dl>; break;
    }
    return <div><h5>{label}</h5><p>{block.annotation}</p></div>;
  }

  return <section aria-label="Interactive prototype" className={styles.workspace} data-phone={platform === "Mobile app"} data-notes={notes}>
    <div className={styles.toolbar}>
      <h3>{expanded ? "Prototype" : "Try the prototype"}</h3>
      <div className={styles.actions}>
        <Button variant="ghost" size="sm" aria-expanded={notes} onClick={() => setNotes(!notes)}><NotebookText size={16} aria-hidden />Design notes</Button>
        <Button variant="ghost" size="sm" onClick={() => onRestart(0)}><RotateCcw size={16} aria-hidden="true" /> Reset</Button>
        <ScreenEditor final={last} screen={screens[step]} otherNames={screens.filter((_, i) => i !== step).map(s => s.screenName)}
          onRemove={screens.length > 1 ? () => {
            onRestart(Math.min(step, screens.length - 2));
            onUpdate(screens.filter((_, i) => i !== step));
          } : undefined}
          onSave={edited => {
            onRestart(step);
            onUpdate(screens.map((s, i) => i === step ? edited : s));
          }} />
        {!workspace && screens.length < UX_COUNTS.screens && <ScreenEditor final otherNames={screens.map(s => s.screenName)}
          onSave={added => { onRestart(screens.length); onUpdate([...screens, added]); }} />}
      </div>
        <Button className={styles.expand} variant="secondary" size="sm" onClick={toggle}>
          {expanded ? <Minimize2 size={16} aria-hidden /> : <Maximize2 size={16} aria-hidden />}
          {expanded ? "Exit full screen" : "Full screen"}
        </Button>
    </div>
    <p className={styles.notice}>Sample data. Edits stay in the preview.</p>
    <div className={styles.layout}>
      {workspace ? <div className={styles.main}>
        {failed && <Alert tone="danger" title="Simulated error">Your changes haven’t been applied. Try that action again.</Alert>}
        <PrototypeWorkspace data={workspace} commit={() => {
          setFailed(failNext);
          setFailNext(false);
          return !failNext;
        }} />
      </div> : <div className={styles.main}>
        {screens.length > 1 && <>
        <nav aria-label="Prototype screens" className={styles.sequence}>
          {screens.map((s, i) => <button type="button" key={s.screenName} onClick={() => go(i)}
            aria-current={step === i ? "step" : undefined}>
            <span>{i + 1}</span>{s.screenName}
          </button>)}
        </nav>
        <div className={styles.compact}>
          <SelectField label="Preview screen" value={String(step)} onChange={e => go(Number(e.target.value))}>
            {screens.map((s, i) => <option key={i} value={String(i)}>{i + 1}. {s.screenName}</option>)}
          </SelectField>
        </div>
        </>}
        <div className={styles.device} data-booking={flow.booking} ref={frame} tabIndex={-1} role="region" aria-label={finished ? "Demo complete" : title}>
          {finished ? <div className={styles.done} role="status">
            <CheckCircle2 size={38} aria-hidden="true" />
            <h4>{flow.booking ? "Booking confirmed" : screen.confirmation || "You’ve finished the demo."}</h4>
            <p>This was a simulation. No changes were made outside the prototype.</p>
            <Summary entries={reference ? [...previous, { id: "reference", label: "Booking reference", value: reference }] : previous} />
            <Button variant="secondary" onClick={() => onRestart(0)}>Try again</Button>
          </div> : <>
            <div className={styles.title}>
              <h4 aria-live="polite">{title}</h4>
              <span>{step + 1} / {screens.length}</span>
            </div>
            <form key={step} autoComplete="off" onSubmit={event => { event.preventDefault(); submit(); }}>
              <Summary entries={previous} />
              {lostHere && taken && !answers[taken.key] && <div data-conflict="" tabIndex={-1} className={styles.conflict}>
                <Alert tone="warning" title={taken.label + " was just booked"}>
                  Choose another available option. We kept the rest of your details.
                </Alert>
              </div>}
              {lookup && rows.length > 0 && !screen.blocks.some(b => b.type === "search") &&
                <TextField type="search" label={"Filter " + lookup.block.label.toLowerCase()} value={query}
                  onChange={e => filterRows(e.target.value, filter)} />}
              {screen.blocks.map((block, index) => {
                const content = renderBlock(block, index);
                return content && <div key={index} data-block={block.type}>{content}</div>;
              })}
              {failed && <Alert tone="danger" title="Simulated error">Your entries are still here. Try the action again to continue.</Alert>}
              <div className={styles.footer}>
                <div role="status" id={hint}>{issue && <p className={styles.issue}><LockKeyhole size={16} aria-hidden="true" />{issue}</p>}</div>
                <div className={styles.ctas}>
                  {step > 0 && (!returning || flow.target !== step - 1) && <Button type="button" variant="ghost" onClick={() => go(step - 1)}><ArrowLeft size={17} aria-hidden="true" /> Back</Button>}
                  {incomplete >= 0 ? <Button type="button" onClick={() => go(incomplete)}>Go to step {incomplete + 1}</Button> :
                    <Button type="submit" disabled={Boolean(issue)} aria-describedby={issue ? hint : undefined}>
                      {returning && <ArrowLeft size={17} aria-hidden="true" />}{failed ? "Retry" : action}{!last && <ArrowRight size={17} aria-hidden="true" />}
                    </Button>}
                </div>
              </div>
              {simulateConflict && <div className={styles.simulation}>
                <Checkbox label="Simulate someone else booking this slot" checked={loseSlot}
                  onChange={e => { setFailNext(false); setFailed(false); setLoseSlot(e.target.checked); }} />
              </div>}
            </form>
          </>}
        </div>
      </div>}
      <aside hidden={!notes} className={styles.notes} aria-label="Design notes">
        <h4>What to try</h4>
        <p>{screen.purpose}</p>
        <details>
          <summary>Design decisions <ChevronRight size={17} aria-hidden="true" /></summary>
          <dl>{screen.blocks.map((block, i) => <div key={i}><dt>{block.label}</dt><dd>{block.annotation}</dd></div>)}</dl>
        </details>
        <div className={styles.recovery}>
          <h4>When something goes wrong</h4>
          <p>{screen.recovery}</p>
          {!finished && workspace?.layout !== "analytics" && workspace?.layout !== "trend" && <div className={styles.scenarios}>
            <Checkbox label="Simulate an error on the next action" checked={failNext}
              onChange={e => { setLoseSlot(false); setFailed(false); setFailNext(e.target.checked); }} />
          </div>}
        </div>
      </aside>
    </div>
  </section>;
}

export function InteractiveScreens(props: Props) {
  const bookings = useRef(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(false);
  const screens = useMemo(() => upgradeTaskPlan(props.screens), [props.screens]);
  const [session, setSession] = useState({ start: 0, version: 0 });
  function toggle() {
    const shell = dialog.current;
    if (!shell) return;
    const target = document.activeElement;
    shell.close();
    if (expanded) shell.show();
    else shell.showModal();
    setExpanded(!expanded);
    if (target instanceof HTMLElement) target.focus({ preventScroll: true });
  }
  return <dialog ref={dialog} open data-lenis-prevent={expanded ? "" : undefined} className={styles.shell} aria-label="Product preview"
    onCancel={event => { event.preventDefault(); if (expanded) toggle(); }}>
    <Playground {...props} screens={screens} key={session.version} initial={Math.min(session.start, screens.length - 1)}
    toggle={toggle} expanded={expanded}
    nextReference={() => "DEMO-" + String(++bookings.current).padStart(4, "0")}
    onRestart={start => setSession({ start, version: session.version + 1 })} />
  </dialog>;
}
