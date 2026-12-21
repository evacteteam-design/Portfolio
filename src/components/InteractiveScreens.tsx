import { useId, useRef, useState } from "react";
import {
  Alert, Badge, BarChart, Button, Checkbox, DateField, SelectField, TextArea, TextField,
} from "@akhil-vanga/design-system";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronRight, LockKeyhole, RotateCcw } from "lucide-react";
import { checkStep, fieldKey, inputKind, matchesItem, recap, updateAnswer, type Answers } from "@/lib/prototype";
import { UX_COUNTS, type UXPlatform, type WireframeBlock, type WireframeScreen } from "@/types/ux-architect";
import { ScreenEditor } from "./ScreenEditor";
import styles from "./interactive-screens.module.css";

type Props = {
  screens: WireframeScreen[];
  platform: UXPlatform;
  onUpdate: (screens: WireframeScreen[]) => void;
};

function Records({ block, answer, onChange, query, status, clear }: {
  block: WireframeBlock;
  answer: string;
  onChange: (value: string) => void;
  query: string;
  status: string;
  clear: () => void;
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
          <span className={styles.rowLabel}><strong>{item.label}</strong>{item.detail && <span>{item.detail}</span>}</span>
          {item.status && <Badge tone={item.blockedReason ? "warning" : selected ? "brand" : "neutral"}>{item.status}</Badge>}
        </>;
        return pick ? <button key={item.id} type="button" aria-pressed={selected} className={styles.record}
          onClick={() => onChange(selected ? "" : item.id)}>{content}</button>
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

function Playground({ screens, platform, onUpdate, initial, onRestart }: Props & {
  initial: number;
  onRestart: (step: number) => void;
}) {
  const [step, setStep] = useState(initial);
  const [reached, setReached] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [failNext, setFailNext] = useState(false);
  const [failed, setFailed] = useState(false);
  const [finished, setFinished] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const hint = useId();
  const screen = screens[step];
  const last = step === screens.length - 1;
  const rows = screen.blocks.filter(b => ["pick", "read"].includes(inputKind(b)));
  const statuses = [...new Set(rows.flatMap(b => b.items?.map(item => item.status).filter(Boolean) ?? []))];
  const action = screen.blocks.find(b => b.type === "cta")?.label ?? (last ? "Finish" : "Continue");
  const title = screen.blocks.find(b => b.type === "header")?.label ?? screen.screenName;
  const incomplete = step > reached ? reached : -1;
  const issue = incomplete >= 0 ? "Complete “" + screens[incomplete].screenName + "” first." : checkStep(screens, step, answers);
  const previous = recap(screens, answers, finished ? screens.length : step);

  function reveal() {
    const panel = frame.current;
    if (!panel) return;
    panel.focus({ preventScroll: true });
    const top = panel.getBoundingClientRect().top;
    if (top < parseFloat(getComputedStyle(panel).scrollMarginTop) || top > window.innerHeight * .45)
      panel.scrollIntoView({ block: "start", behavior: "instant" });
  }

  function go(index: number) {
    setStep(index);
    setFinished(false);
    setFailed(false);
    setFailNext(false);
    setQuery("");
    setFilter("");
    requestAnimationFrame(reveal);
  }

  function submit() {
    if (issue) return;
    if (failNext) {
      setFailNext(false);
      setFailed(true);
    } else if (!last) {
      setReached(Math.max(reached, step + 1));
      go(step + 1);
    } else {
      setFinished(true);
      setFailed(false);
      requestAnimationFrame(reveal);
    }
  }

  function filterRows(text: string, status: string) {
    setQuery(text);
    setFilter(status);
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
    const change = (next: string) => {
      setReached(Math.min(reached, step));
      setAnswers(prev => updateAnswer(prev, screen, step, index, next));
    };
    const kind = inputKind(block);
    const caption = label + (block.required ? "" : " (optional)");
    switch (kind) {
      case "date": return <DateField label={caption} value={value} onChange={change} required={block.required} />;
      case "check": return <Checkbox label={caption} checked={!!value} onChange={e => change(e.target.checked ? "Confirmed" : "")} />;
      case "choice": return <SelectField label={caption} value={value} required={block.required} onChange={e => change(e.target.value)}>
        <option value="">Choose an option</option>
        {items.map((item, i) => <option key={i} value={String(i)}>{[item.label, item.detail, item.status].filter(Boolean).join(" · ")}</option>)}
      </SelectField>;
      case "number":
      case "text": return <TextField label={caption} type={kind} step={kind === "number" ? "any" : undefined}
        value={value} required={block.required} onChange={e => change(e.target.value)} maxLength={120} />;
      case "note": return <TextArea label={caption} value={value} required={block.required}
        onChange={e => change(e.target.value)} rows={3} maxLength={360} />;
      case "chat": return <Chat block={block} />;
      case "search": if (rows.length) return <TextField label={label} type="search" value={query}
        onChange={e => filterRows(e.target.value, filter)} />; break;
      case "tabs": if (statuses.length) return <div className={styles.filters} role="group" aria-label={label}>
        {["", ...statuses].map(status => <Button key={status} type="button" aria-pressed={filter === status} size="sm"
          variant={status === filter ? "primary" : "secondary"} onClick={() => filterRows(query, status)}>{status || "All"}</Button>)}
      </div>; break;
      case "read":
      case "pick": return <Records {...{ block, query }} answer={value} onChange={change} status={filter} clear={() => filterRows("", "")} />;
      case "chart": {
        const data = items.filter(item => item.detail.trim() && Number.isFinite(Number(item.detail)) && Number(item.detail) >= 0)
          .map(item => ({ label: item.label, value: Number(item.detail) }));
        if (data.length && data.length === items.length) return <BarChart title={label} data={data} />;
        break;
      }
      case "metric": if (items.length) return <dl className={styles.metrics}>
        {items.map((item, i) => <div key={i}><dt>{item.label}</dt><dd>{item.detail}</dd></div>)}
      </dl>; break;
    }
    return <div><h5>{label}</h5><p>{block.annotation}</p></div>;
  }

  return <section aria-label="Interactive prototype" className={styles.workspace} data-phone={platform === "Mobile app"}>
    <div className={styles.toolbar}>
      <h3>Try the prototype</h3>
      <div className={styles.actions}>
        <Button variant="ghost" size="sm" onClick={() => onRestart(0)}><RotateCcw size={16} aria-hidden="true" /> Reset</Button>
        <ScreenEditor screen={screen} otherNames={screens.filter((_, i) => i !== step).map(s => s.screenName)}
          onRemove={screens.length > 1 ? () => {
            onRestart(Math.min(step, screens.length - 2));
            onUpdate(screens.filter((_, i) => i !== step));
          } : undefined}
          onSave={edited => {
            onRestart(step);
            onUpdate(screens.map((s, i) => i === step ? edited : s));
          }} />
        {screens.length < UX_COUNTS.screens && <ScreenEditor otherNames={screens.map(s => s.screenName)}
          onSave={added => { onRestart(screens.length); onUpdate([...screens, added]); }} />}
      </div>
    </div>
    <p className={styles.notice}>Use sample data only. Nothing you enter here is sent or saved.</p>
    <div className={styles.layout}>
      <div className={styles.main}>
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
        <div className={styles.device} ref={frame} tabIndex={-1} role="region" aria-label={finished ? "Demo complete" : title}>
          {finished ? <div className={styles.done} role="status">
            <CheckCircle2 size={38} aria-hidden="true" />
            <h4>{screen.confirmation || "You’ve finished the demo."}</h4>
            <p>This was a simulation. No changes were made outside the prototype.</p>
            <Summary entries={previous} />
            <Button variant="secondary" onClick={() => onRestart(0)}>Try again</Button>
          </div> : <>
            <div className={styles.title}>
              <h4 aria-live="polite">{title}</h4>
              <span>{step + 1} / {screens.length}</span>
            </div>
            <form key={step} autoComplete="off" onSubmit={event => { event.preventDefault(); submit(); }}>
              <Summary entries={previous} />
              {screen.blocks.map((block, index) => {
                const content = renderBlock(block, index);
                return content && <div key={index}>{content}</div>;
              })}
              {failed && <Alert tone="danger" title="Simulated error">Your entries are still here. Try the action again to continue.</Alert>}
              <div className={styles.footer}>
                <div role="status" id={hint}>{issue && <p className={styles.issue}><LockKeyhole size={16} aria-hidden="true" />{issue}</p>}</div>
                <div className={styles.ctas}>
                  {step > 0 && <Button type="button" variant="ghost" onClick={() => go(step - 1)}><ArrowLeft size={17} aria-hidden="true" /> Back</Button>}
                  {incomplete >= 0 ? <Button type="button" onClick={() => go(incomplete)}>Go to step {incomplete + 1}</Button> :
                    <Button type="submit" disabled={Boolean(issue)} aria-describedby={issue ? hint : undefined}>
                      {failed ? "Retry" : action}{!last && <ArrowRight size={17} aria-hidden="true" />}
                    </Button>}
                </div>
              </div>
            </form>
          </>}
        </div>
      </div>
      <aside className={styles.notes} aria-label="Design notes">
        <h4>What to try</h4>
        <p>{screen.purpose}</p>
        <details>
          <summary>Design decisions <ChevronRight size={17} aria-hidden="true" /></summary>
          <dl>{screen.blocks.map((block, i) => <div key={i}><dt>{block.label}</dt><dd>{block.annotation}</dd></div>)}</dl>
        </details>
        <div className={styles.recovery}>
          <h4>When something goes wrong</h4>
          <p>{screen.recovery}</p>
          {!finished && <Checkbox label="Simulate an error on the next action" checked={failNext}
            onChange={e => { setFailed(false); setFailNext(e.target.checked); }} />}
        </div>
      </aside>
    </div>
  </section>;
}

export function InteractiveScreens(props: Props) {
  const [session, setSession] = useState({ start: 0, version: 0 });
  return <Playground {...props} key={session.version} initial={Math.min(session.start, props.screens.length - 1)}
    onRestart={start => setSession({ start, version: session.version + 1 })} />;
}
