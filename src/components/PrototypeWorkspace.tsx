import { useRef, useState, type ReactNode } from "react";
import { ActionRow, IconButton, Alert, Badge, BarChart, Button, EmptyState, LineChart, Progress, ProgressRing, QuantityStepper, SearchField, SegmentedControl, RangeSlider, SelectField, TextArea, TextField } from "@akhil-vanga/design-system";
import { Activity, ArrowUpDown, CalendarDays, Check, CheckCheck, ChevronRight, CircleCheckBig, CircleDashed, CircleDot, ClipboardList, FileCheck2, Flag, Headphones, Inbox, Package, Plus, Send, ShoppingBag, X } from "lucide-react";
import { basketLines, compareLines, initialWork, totals, type WorkItem, type Workspace } from "@/lib/prototype-workspace";
import styles from "./prototype-workspace.module.css";

type SurfaceProps = { data: Workspace; commit: (apply: () => void) => void };
const symbols = { tracker: ClipboardList, store: ShoppingBag, inbox: Inbox, compare: FileCheck2, analytics: Activity, trend: Activity };

function Frame({ data, actions, children }: { data: Workspace; actions?: ReactNode; children: ReactNode }) {
  const Icon = symbols[data.layout];
  return <div className={styles.app}>
    <header className={styles.bar}>
      <h4><span><Icon size={21} aria-hidden /></span>{data.title}</h4>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
    {children}
  </div>;
}

function Filter({ value, options, change, name }: {
  value: string; options: string[]; change: (s: string) => void; name: string;
}) {
  return <SegmentedControl label={name} options={options} value={value} onChange={change} />;
}

function Find({ value, set, label }: { value: string; set: (s: string) => void; label: string }) {
  return <div className={styles.find}><SearchField label={label} value={value} onChange={set} /></div>;
}

function Empty({ reset }: { reset: () => void }) {
  return <EmptyState title="No matches" description="Try a different search or clear the filters."
    action={<Button variant="secondary" onClick={reset}>Clear filters</Button>} />;
}

function formatDay(offset: number, long = false) {
  const day = new Date();
  day.setDate(day.getDate() + offset);
  return day.toLocaleDateString("en-US", long ? { weekday: "long", day: "numeric", month: "long" } : { weekday: "short", day: "numeric" });
}

function TaskSummary({ tasks, week }: { tasks: WorkItem[]; week: boolean }) {
  const { done, underway, open } = totals(tasks);
  const bands = [
    { label: "Completed", count: done, Icon: CircleCheckBig },
    { label: "In progress", count: underway, Icon: CircleDot },
    { label: "Not started", count: open, Icon: CircleDashed },
  ];
  return <aside className={styles.summary} aria-label="Progress summary">
    <h5>{week ? "Next 7 days" : "Today’s progress"}</h5>
    <div className={styles.gauge} aria-live="polite"><ProgressRing label="Tasks completed" value={done} max={tasks.length} /></div>
    <dl>{bands.map(({ label, count, Icon }) => <div key={label}><dt><Icon size={17} aria-hidden />{label}</dt><dd>{count}</dd></div>)}</dl>
    {week && <div className={styles.week}>
      <LineChart title="Tasks by day" data={Array.from({ length: 7 }, (_, day) => ({ label: formatDay(day), value: tasks.filter(t => t.day === day).length }))} />
    </div>}
  </aside>;
}

function Tracker({ data, commit }: SurfaceProps) {
  const [tasks, setTasks] = useState(() => initialWork(data.items));
  const [range, setRange] = useState("Today");
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<WorkItem | null>(null);
  const [notice, setNotice] = useState("");
  const editor = useRef<HTMLFormElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const week = range === "Next 7 days";
  const inRange = tasks.filter(t => week || !t.day);
  const visible = inRange.filter(t => (filter === "All" || (filter === "Open" ? t.progress < 100 : t.progress === 100))
    && (t.title + " " + t.detail + " " + t.priority).toLowerCase().includes(search.trim().toLowerCase()));
  function edit(task: WorkItem) {
    setNotice("");
    setDraft(task);
    requestAnimationFrame(() => editor.current?.querySelector("input")?.focus());
  }
  function close() {
    setDraft(null);
    addButton.current?.focus({ preventScroll: true });
  }
  function save(task: WorkItem) {
    commit(() => {
      const adding = task.id < 0;
      setTasks(adding ? [{ ...task, id: tasks.length }, ...tasks] : tasks.map(t => t.id === task.id ? task : t));
      setNotice(task.title + (adding ? " added." : " updated."));
      if (task.day) setRange("Next 7 days");
      setSearch(""); setFilter("All");
      close();
    });
  }
  function toggle(task: WorkItem) {
    commit(() => {
      const reopening = task.progress === 100;
      const progress = reopening ? task.previousProgress ?? 0 : 100;
      setTasks(tasks.map(t => t.id === task.id ? { ...t, progress, previousProgress: reopening ? undefined : t.progress } : t));
      setNotice(task.title + (reopening ? " reopened." : " completed."));
    });
  }
  return <Frame data={data} actions={<>
    <Filter name="Date range" options={["Today", "Next 7 days"]} value={range} change={setRange} />
    <Button ref={addButton} disabled={!!draft} onClick={() => edit({ id: -1, title: "", detail: "", priority: "Normal", day: 0, progress: 0 })}>
      <Plus size={17} aria-hidden />{data.action || "Add task"}
    </Button>
  </>}>
    <div className={styles.split} data-editing={!!draft}>
      <div className={styles.body}>
        <div className={styles.heading}><h5><CalendarDays size={20} aria-hidden />{week ? "Week ahead" : formatDay(0, true)}</h5>
          <span>{inRange.length} {inRange.length === 1 ? "task" : "tasks"}</span></div>
        <div className={styles.controls}>
          <Filter name="Task status" options={["All", "Open", "Done"]} value={filter} change={setFilter} />
          <Find label="Search tasks" value={search} set={setSearch} />
        </div>
        {!visible.length && <Empty reset={() => { setSearch(""); setFilter("All"); setRange("Next 7 days"); }} />}
        {visible.map(task => <div key={task.id} className={styles.task} data-selected={draft?.id === task.id}>
          <IconButton variant="ghost" type="button" label={(task.progress === 100 ? "Reopen " : "Complete ") + task.title}
            className={styles.check} disabled={!!draft} onClick={() => toggle(task)} data-done={task.progress === 100}>
            <span>{task.progress === 100 && <Check size={15} aria-hidden />}</span>
          </IconButton>
          <ActionRow className={styles.taskLink} onClick={() => edit(task)} disabled={!!draft} aria-label={"Edit " + task.title}>
            <span><strong>{task.title}</strong><small>{[task.detail, week ? formatDay(task.day) : ""].filter(Boolean).join(" · ")}</small></span>
            <span className={styles.priority} data-level={task.priority}><Flag size={14} aria-hidden />{task.priority}</span>
            <span className={styles.percent}><Progress label={task.title} value={task.progress} />{task.progress}%</span>
            <ChevronRight size={17} aria-hidden />
          </ActionRow>
        </div>)}
        <p className={styles.notice} role="status">{notice}</p>
      </div>
      {draft ? <form ref={editor} className={styles.edit} onSubmit={e => { e.preventDefault(); if (draft.title.trim()) save({ ...draft, title: draft.title.trim() }); }}>
        <div className={styles.heading}><h5>{draft.id < 0 ? "New task" : "Edit task"}</h5>
          <Button variant="ghost" type="button" aria-label="Close task" onClick={close}><X size={17} /></Button></div>
        <TextField required label="Task name" maxLength={90} value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} />
        <TextField label="Project or notes" maxLength={140} value={draft.detail} onChange={e => setDraft({ ...draft, detail: e.target.value })} />
        <SelectField label="Priority" value={draft.priority} onChange={e => setDraft({ ...draft, priority: e.target.value })}>
          {["High", "Normal", "Low"].map(p => <option key={p}>{p}</option>)}
        </SelectField>
        <SelectField label="Scheduled for" value={String(draft.day)} onChange={e => setDraft({ ...draft, day: Number(e.target.value) })}>
          {Array.from({ length: 7 }, (_, n) => <option key={n} value={n}>{n ? formatDay(n, true) : "Today"}</option>)}
        </SelectField>
        <RangeSlider label={"Progress · " + draft.progress + "%"} value={draft.progress} onChange={progress => setDraft({ ...draft, progress, previousProgress: progress === 100 ? draft.progress : undefined })} />
        <Button type="submit" disabled={!draft.title.trim()}>Save task</Button>
      </form> : <TaskSummary tasks={inRange} week={week} />}
    </div>
  </Frame>;
}

function Store({ data, commit }: SurfaceProps) {
  const [counts, setCounts] = useState<Record<number, number>>({});
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const bag = useRef<HTMLElement>(null);
  const [ordered, setOrdered] = useState(false);
  const { lines, total } = basketLines(data.items, counts);
  const money = new Intl.NumberFormat("en-US", { style: "currency", currency: data.currency });
  const categories = [...new Set(["All", ...data.items.map(i => i.status).filter(Boolean)])];
  const products = data.items.map((item, id) => ({ ...item, id })).filter(i =>
    (category === "All" || i.status === category) && (i.label + " " + i.detail).toLowerCase().includes(query.toLowerCase().trim()));
  function adjust(id: number, delta: number) {
    setCounts(prev => ({ ...prev, [id]: Math.min(99, Math.max(0, (prev[id] || 0) + delta)) }));
  }
  return <Frame data={data} actions={<Button size="sm" variant="secondary" onClick={() => {
    bag.current?.focus({ preventScroll: true });
    bag.current?.scrollIntoView({ block: "nearest" });
  }}><ShoppingBag size={16} aria-hidden />{ordered ? "Order summary" : "View bag (" + lines.reduce((num, line) => num + line.count, 0) + ")"}</Button>}>
    <div className={styles.split}>
      <div className={styles.body}>
        <div className={styles.controls}>
          {categories.length > 1 && <Filter name="Categories" options={categories} value={category} change={setCategory} />}
          <Find label="Search products" value={query} set={setQuery} />
        </div>
        {!products.length && <Empty reset={() => { setCategory("All"); setQuery(""); }} />}
        <div className={styles.products}>
          {products.map(item => <div key={item.id}>
            <span className={styles.package}><Package aria-hidden size={30} />{item.status}</span>
            <h5>{item.label}</h5><p>{item.detail}</p>
            {item.blockedReason && <small>{item.blockedReason}</small>}
            <div className={styles.heading}><strong>{money.format(item.amount!)}</strong>
              <Button size="sm" variant="secondary" aria-label={"Add " + item.label} disabled={ordered || !!item.blockedReason || counts[item.id] >= 99}
                onClick={() => adjust(item.id, 1)}><Plus size={16} aria-hidden />Add</Button></div>
          </div>)}
        </div>
      </div>
      <aside ref={bag} tabIndex={-1} aria-label="Shopping bag" className={styles.side}>
        <h5>{ordered ? "Order summary" : "Your bag"}</h5>
        {!lines.length && <p>Add a product to see your total.</p>}
        {lines.map(({ item, count, cents, id }) => <div className={styles.line} key={id}>
          <strong>{item.label}</strong>
          <div className={styles.heading}>
            {ordered ? <span>Qty {count}</span> : <QuantityStepper label={item.label} value={count} onChange={n => adjust(id, n - count)} />}
            <span>{money.format(cents / 100)}</span>
          </div>
        </div>)}
        <div className={styles.heading} role="status">Total <strong>{money.format(total)}</strong></div>
        {ordered ? <><Alert tone="success" title="Demo order placed">No payment was taken.</Alert>
          <Button variant="secondary" onClick={() => { setOrdered(false); setCounts({}); }}>Start another order</Button></> :
          <Button disabled={!lines.length} onClick={() => commit(() => setOrdered(true))}><ShoppingBag size={16} aria-hidden />{data.action || "Place order"}</Button>}
      </aside>
    </div>
  </Frame>;
}

function InboxView({ data, commit }: SurfaceProps) {
  const [threads, setThreads] = useState(() => data.items.map((item, id) => ({ ...item, id, done: false, draft: "", replies: [] as string[] })));
  const [query, setQuery] = useState("");
  const [bucket, setBucket] = useState("Open");
  const [selected, setSelected] = useState(0);
  const choices = threads.filter(t => t.done === (bucket === "Resolved") && [t.label, t.detail, t.status, ...t.replies].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const thread = choices.find(t => t.id === selected) ?? choices[0];
  function update(patch: Partial<typeof thread>) {
    setThreads(prev => prev.map(t => t.id === thread.id ? { ...t, ...patch } : t));
  }
  return <Frame data={data} actions={<Filter name="Ticket status" options={["Open", "Resolved"]} value={bucket} change={setBucket} />}>
    <div className={styles.inbox}>
      <div className={styles.queue}>
        <Find value={query} set={setQuery} label="Search conversations" />
        {!choices.length && <Empty reset={() => { setQuery(""); setBucket(threads.some(t => !t.done) ? "Open" : "Resolved"); }} />}
        {choices.map(t => <ActionRow key={t.id} selected={thread?.id === t.id} onClick={() => setSelected(t.id)}>
          <small>{t.status} · #{String(1001 + t.id)}</small>
          <strong>{t.label}</strong><span>{t.draft ? "Draft · " + t.draft : t.replies.at(-1) || t.detail}</span>
        </ActionRow>)}
      </div>
      {thread ? <div className={styles.body}>
        <div className={styles.heading}><h5>{thread.label}</h5>
          <Button variant="secondary" size="sm" disabled={!!thread.blockedReason || !!thread.draft.trim()} onClick={() => commit(() => {
            update({ done: !thread.done });
            setSelected(thread.id); setBucket(thread.done ? "Open" : "Resolved");
          })}><CheckCheck size={17} aria-hidden />{thread.done ? "Reopen" : "Resolve"}</Button>
        </div>
        <div role="log" className={styles.thread}>
          <p><strong>Customer</strong>{thread.detail}</p>
          {thread.replies.map((reply, i) => <p key={i}><strong>You</strong>{reply}</p>)}
        </div>
        {thread.blockedReason ? <Alert tone="warning" title="Reply unavailable">{thread.blockedReason}</Alert> :
          thread.done ? <Alert tone="success" title="Resolved">Reopen the conversation to reply.</Alert> :
            <form className={styles.reply} onSubmit={e => {
              e.preventDefault();
              if (thread.draft.trim()) commit(() => update({ replies: [...thread.replies, thread.draft.trim()], draft: "" }));
            }}>
              <TextArea label="Your reply" rows={3} value={thread.draft} maxLength={1200} onChange={e => update({ draft: e.target.value })} />
              <Button type="submit" disabled={!thread.draft.trim()}>{data.action || "Send reply"} <Send size={16} aria-hidden /></Button>
            </form>}
      </div> : <div className={styles.empty}><Headphones aria-hidden />No conversations in this view.</div>}
    </div>
  </Frame>;
}

function Compare({ data, commit }: SurfaceProps) {
  const [decisions, setDecisions] = useState<Record<number, string>>({});
  const [selected, setSelected] = useState(0);
  const [filter, setFilter] = useState("All");
  const evidence = useRef<HTMLElement>(null);
  const rows = compareLines(data).map((row, id) => ({ ...row, id }));
  const visible = rows.filter(r => filter === "All" || (filter === "Needs review" ? !decisions[r.id] : decisions[r.id] === filter));
  const row = visible.find(r => r.id === selected) ?? visible[0];
  const money = new Intl.NumberFormat("en-US", { currency: data.currency, style: "currency" });
  const price = (n?: number) => n == null ? "Missing" : money.format(n);
  const blocked = row && (row.item.blockedReason || row.reference?.blockedReason);
  function decide(result: string) {
    commit(() => setDecisions(prev => ({ ...prev, [row.id]: result })));
  }
  return <Frame data={data} actions={<Badge tone="brand">{rows.filter(r => !decisions[r.id]).length} to review</Badge>}>
    <div className={styles.split}>
      <div className={styles.body}>
        <Filter name="Review status" options={["All", "Needs review", "Flagged", "Reviewed"]} value={filter} change={setFilter} />
        <div className={styles.table}>
          <div><span>Line item</span><span>Billed</span><span>Agreed</span></div>
          {visible.map(r => <ActionRow key={r.id} selected={row?.id === r.id} onClick={() => {
            setSelected(r.id);
            evidence.current?.scrollIntoView({ block: "nearest" });
          }}>
            <span><strong>{r.item.label}</strong>
              <small data-tone={decisions[r.id] ? undefined : r.difference === 0 ? "match" : "warning"}>{decisions[r.id] || (r.difference == null ? "Missing evidence" : r.difference ? "Difference " + price(r.difference) : "Match")}</small></span>
            <span>{price(r.item.amount)}</span><span>{price(r.reference?.amount)}</span>
          </ActionRow>)}
        </div>
        {!row && <Empty reset={() => setFilter("All")} />}
      </div>
      {row && <aside ref={evidence} className={styles.side}>
        <h5>{row.item.label}</h5>
        {["Invoice", "Contract"].map((label, i) => {
          const source = i ? row.reference : row.item;
          return <div key={label} className={styles.evidence}>
            <div className={styles.heading}><strong>{label}</strong><strong>{price(source?.amount)}</strong></div>
            <p>{source?.detail || "No supporting text available."}</p>
          </div>;
        })}
        <div role="status">{decisions[row.id] && <Badge tone="brand">{decisions[row.id]}</Badge>}</div>
        {blocked || row.difference === null ? <Alert title="Check the source" tone="warning">{blocked || (decisions[row.id] ? "The rate needs to be confirmed." : "A rate is missing. Flag the line for follow-up.")}</Alert>
          : <Button onClick={() => decide("Reviewed")} disabled={decisions[row.id] === "Reviewed"}>{data.action || "Mark reviewed"}</Button>}
        <Button variant="secondary" onClick={() => decide("Flagged")} disabled={decisions[row.id] === "Flagged"}><Flag size={16} aria-hidden />Flag for follow-up</Button>
        {decisions[row.id] && <Button variant="ghost" onClick={() => decide("")}>Undo decision</Button>}
      </aside>}
    </div>
  </Frame>;
}

function Analytics({ data }: SurfaceProps) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("All");
  const [ascending, setAscending] = useState(false);
  const [selected, setSelected] = useState(0);
  const trend = data.layout === "trend";
  const formatValue = (value: number) => value.toLocaleString() + (/%|percent/i.test(data.source) ? "%" : "");
  const groups = [...new Set(["All", ...data.items.map(i => i.status).filter(Boolean)])];
  const series = data.items.map((item, id) => ({ ...item, id, value: item.amount! }))
    .filter(i => (group === "All" || i.status === group) && i.label.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a,b) => trend ? a.id - b.id : ascending ? a.value - b.value : b.value - a.value);
  const current = series.find(row => row.id === selected) ?? series[0];
  const Chart = trend ? LineChart : BarChart;
  return <Frame data={data} actions={<Find value={query} set={setQuery} label={trend ? "Find a period" : "Find a category"} />}>
    <div className={styles.split}>
      <div className={styles.body}>
        <div className={styles.controls}>
          {groups.length > 1 && <Filter name="Groups" options={groups} change={setGroup} value={group} />}
          {!trend && <Button variant="secondary" size="sm" onClick={() => setAscending(!ascending)}><ArrowUpDown size={16} />{ascending ? "Low to high" : "High to low"}</Button>}
        </div>
        {current ? <Chart title={data.source} data={series} formatValue={formatValue}
          selectedIndex={series.indexOf(current)} onSelect={index => setSelected(series[index].id)} /> : <Empty reset={() => { setQuery(""); setGroup("All"); }} />}
      </div>
      {current && <aside className={styles.side}>
        <h5>{data.action || "Inspect a value"}</h5>
        <SelectField label={trend ? "Period" : "Category"} value={String(current.id)} onChange={e => setSelected(Number(e.target.value))}>
          {series.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
        </SelectField>
        <div aria-live="polite">
          <strong className={styles.number}>{formatValue(current.value)}</strong>
          <p>{current.detail}</p>
        </div>
        <small>{data.source} · {series.length} visible</small>
      </aside>}
    </div>
  </Frame>;
}

const surfaces = { tracker: Tracker, inbox: InboxView, store: Store, compare: Compare, analytics: Analytics, trend: Analytics };
export function PrototypeWorkspace(props: SurfaceProps) {
  const Surface = surfaces[props.data.layout];
  return <Surface {...props} />;
}
