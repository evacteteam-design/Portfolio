import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@akhil-vanga/design-system";
import {
  UX_COUNTS, UX_TEXT_LIMITS, WIREFRAME_BLOCK_TYPES, isWireframeScreen, calculationOps, type Calculation,
  type PrototypeItem, type PrototypeControl, type WireframeBlock, type WireframeBlockType, type WireframeScreen,
} from "@/types/ux-architect";
import { finalAction } from "@/lib/prototype";
import { workspaceFor } from "@/lib/prototype-workspace";
import { starterScreen } from "@/lib/working-plan";
import styles from "./brief-reader.module.css";

const controls = {
  form: { text: "Short text", note: "Long text", number: "Number", choice: "Dropdown", check: "Confirmation" },
  rows: { pick: "Select one item", inspect: "Select and check eligibility on the next screen", read: "Read only" },
};

const operations: Record<Calculation["operation"], string> = {
  add: "Add", subtract: "First minus second", multiply: "Multiply", divide: "First divided by second",
  percentOf: "Second percent of first", ratioPercent: "First as a percentage of second",
  percentChange: "Percentage change from second to first", average: "Average", min: "Lower value", max: "Higher value",
};

function FormulaEditor({ value, change }: { value?: Calculation; change: (next?: Calculation) => void }) {
  return <>
    <label>Calculation<select value={value?.operation ?? ""} onChange={e => {
      const operation = calculationOps.find(op => op === e.target.value);
      change(operation ? { left: "", right: "", unit: "", ...value, operation } : undefined);
    }}>
      <option value="">None</option>
      {calculationOps.map(op => <option key={op} value={op}>{operations[op]}</option>)}
    </select></label>
    {value && <>
      <p>Use the exact labels of earlier numbers, selections or calculated results.</p>
      {(["left", "right", "unit"] as const).map(key => <label key={key}>
        {{left: "First field", right: "Second field", unit: "Result unit (optional)"}[key]}
        <input required={key !== "unit"} maxLength={key === "unit" ? 24 : 80} value={value[key]}
          onChange={e => change({ ...value, [key]: e.target.value })} />
      </label>)}
    </>}
  </>;
}

function ExampleEditor({ block, update, layout }: { block: WireframeBlock; layout?: WireframeScreen["layout"]; update: (change: Partial<WireframeBlock>) => void }) {
  const workspace = layout && layout !== "flow";
  const { type, control, items = [] } = block;
  const rows = ["list", "card-grid", "map", "media"].includes(type);
  const options = type === "form" ? controls.form : rows ? controls.rows : null;
  const selectable = rows && control !== "read";
  const needsItems = rows || control === "choice" || ["chat", "metric", "chart"].includes(type);
  function itemField(index: number, key: Exclude<keyof PrototypeItem, "amount" | "dayOffset">, title: string) {
    const numeric = !workspace && type === "chart" && key === "detail";
    return <label>{title}<input required={key === "label" || numeric}
      type={numeric ? "number" : "text"} min={0} step="any"
      value={items[index][key]} maxLength={UX_TEXT_LIMITS.example[key]}
      onChange={event => update({ items: items.map((item, j) => j === index ? { ...item, [key]: event.target.value } : item) })} /></label>;
  }
  return <>
    {options && !workspace && <label>Interaction<select value={control && control in options ? control : rows ? "pick" : "text"}
      onChange={event => {
        const next = event.target.value as PrototypeControl;
        update({ control: next, required: next !== "read" && !!block.required,
          items: rows || next === "choice" ? items : [] });
      }}>
      {Object.entries(options).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
    </select></label>}
    {!workspace && (type === "form" || type === "calendar" || selectable) &&
      <label className={styles.required}><input type="checkbox" checked={!!block.required}
        onChange={event => update({ required: event.target.checked })} />Required to continue</label>}
    {needsItems && <>
      {items.map((_, index) => <fieldset key={index}>
        <div><strong>Example {index + 1}</strong>
          <button type="button" aria-label={"Remove example " + (index + 1)}
            onClick={() => update({ items: items.filter((_, i) => i !== index) })}><Trash2 size={16} /></button>
        </div>
        {itemField(index, "label", "Example label")}
        {itemField(index, "detail", !workspace && type === "chart" ? "Value" : "Detail")}
        {(rows || control === "choice" || layout === "analytics") && itemField(index, "status", layout === "tracker" ? "Priority (High, Normal or Low)" : "Status or group")}
        {layout === "tracker" && <label>Scheduled day
          <select value={items[index].dayOffset ?? 0} onChange={event => update({
            items: items.map((item, j) => j === index ? { ...item, dayOffset: Number(event.target.value) } : item),
          })}>
            {["Today", "Tomorrow", "In 2 days", "In 3 days", "In 4 days", "In 5 days", "In 6 days"].map((day, i) => <option key={day} value={i}>{day}</option>)}
          </select></label>}
        {(workspace ? layout !== "inbox" : selectable || control === "choice") && <label>{!workspace ? "Calculation value (optional)" : layout === "tracker" ? "Completion (%)" : "Amount"}
          <input type="number" min={0} max={layout === "tracker" ? 100 : 1e9} step={layout === "tracker" ? 1 : "any"}
            required={!!workspace && layout !== "compare"} value={items[index].amount ?? ""} onChange={event => update({
              items: items.map((item, j) => j === index ? { ...item, amount: event.target.value === "" ? undefined : event.target.valueAsNumber } : item),
            })} />
        </label>}
        {(workspace ? layout === "store" || layout === "inbox" || layout === "compare" : selectable || control === "choice") && itemField(index, "blockedReason", "Reason to block this option (leave blank to allow)")}
      </fieldset>)}
      {items.length < UX_COUNTS.examples && <button type="button" className={styles.editLink} onClick={() =>
        update({ items: [...items, { label: "", detail: "", status: "", blockedReason: "" }] })}>
        <Plus size={16} /> Add example
      </button>}
    </>}
  </>;
}

export function ScreenEditor({ screen, otherNames, final, onSave, onRemove }: {
  screen?: WireframeScreen;
  final: boolean;
  onRemove?: () => void;
  otherNames: string[];
  onSave: (next: WireframeScreen) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(() => screen ?? starterScreen(""));
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState("");
  const limits = UX_TEXT_LIMITS.screen;

  function blocks(next: WireframeBlock[]) {
    setDraft({ ...draft, blocks: next });
  }

  function update(index: number, change: Partial<WireframeBlock>) {
    blocks(draft.blocks.map((block, i) => i === index ? { ...block, ...change } : block));
  }

  const fixedLayout = !!draft.layout && draft.layout !== "flow";
  function move(index: number, offset: number) {
    const next = [...draft.blocks];
    const [item] = next.splice(index, 1);
    next.splice(index + offset, 0, item);
    blocks(next);
  }

  return (
    <>
      <button type="button" className={styles.editLink} aria-label={screen ? "Edit screen · " + screen.screenName : "Add screen"}
        onClick={() => {
          setRemoving(false);
          setDraft(screen ?? starterScreen(""));
          setError("");
          dialog.current?.showModal();
          dialog.current?.scrollTo(0, 0);
        }}>{screen ? <><Pencil size={15} aria-hidden="true" /> Edit screen</>
          : <><Plus size={17} aria-hidden="true" /> Add screen</>}</button>
      <dialog ref={dialog} className={styles.dialog} aria-label={screen ? "Edit " + screen.screenName : "Add a screen"} data-lenis-prevent="">
        <form onSubmit={event => {
          event.preventDefault();
          const next = { ...draft, screenName: draft.screenName.trim() };
          if (next.blocks.some(block => (block.control === "choice" || block.control === "pick" || block.control === "inspect" ||
              (block.required && ["list", "card-grid", "media", "map"].includes(block.type))) &&
              !block.items?.some(item => !item.blockedReason.trim()))) {
            setError("Give every selection at least one available example.");
            return;
          }
          if (!isWireframeScreen(next)) {
            setError("Give each field a value before saving.");
            return;
          }
          if (draft.layout && draft.layout !== "flow" && !workspaceFor([next])) {
            setError("Keep the original data blocks, with unique rows and valid amounts, or switch to a step-by-step flow.");
            return;
          }
          const key = (name: string) => name.toLowerCase().trim().replace(/\s+/g, " ");
          if (otherNames.some(name => key(name) === key(next.screenName))) {
            setError("Another screen already has this name. Choose a different one.");
            return;
          }
          onSave(next);
          dialog.current?.close();
        }}>
          <header><h3>{screen ? "Edit this screen" : "Add a screen"}</h3>
            <button type="button" aria-label="Close editor" onClick={() => dialog.current?.close()}><X size={21} /></button>
          </header>
          <p>{fixedLayout ? "Edit the labels and sample data here. Switch to a step-by-step flow to change the layout." : "Name the screen and arrange its content from top to bottom."} Save the plan to keep your changes in this browser.</p>
          <label>Screen name<input required value={draft.screenName} maxLength={limits.screenName}
            onChange={event => setDraft({ ...draft, screenName: event.target.value })} /></label>
          <label>What can someone do here?<textarea required rows={2} value={draft.purpose} maxLength={limits.purpose}
            onChange={event => setDraft({ ...draft, purpose: event.target.value })} /></label>
          <label>How can they recover if something goes wrong?<textarea required rows={2} value={draft.recovery} maxLength={limits.recovery}
            onChange={event => setDraft({ ...draft, recovery: event.target.value })} /></label>
          {screen?.layout && screen.layout !== "flow" && <label>Interaction
            <select value={draft.layout} onChange={event => setDraft({ ...draft, layout: event.target.value as WireframeScreen["layout"] })}>
              <option value={screen.layout}>Interactive {screen.layout}</option>
              <option value="flow">Step-by-step flow</option>
            </select>
          </label>}
          {final && (!draft.layout || draft.layout === "flow") && <label>What should the last button do?
            <select value={draft.outcome ?? ""} onChange={event => setDraft({ ...draft,
              outcome: (event.target.value || undefined) as WireframeScreen["outcome"] })}>
              <option value="">Infer from the button label</option>
              <option value="standard">Finish with a confirmation</option>
              {otherNames.length > 0 && <option value="return-to-list">Return to the selection</option>}
              <option value="booking">Confirm a booking with a demo reference</option>
            </select>
          </label>}
          {final && (!draft.layout || draft.layout === "flow") && finalAction(draft) === "standard" && <label>Confirmation<input value={draft.confirmation ?? ""} maxLength={UX_TEXT_LIMITS.confirmation}
            onChange={event => setDraft({ ...draft, confirmation: event.target.value || undefined })} /></label>}
          {draft.blocks.map((block, i) => (
            <fieldset key={i} aria-label={"Block " + (i + 1)}>
              <div>
                <strong>Block {i + 1}</strong>
                {!fixedLayout && <><button type="button" aria-label={"Move block " + (i + 1) + " up"} disabled={!i} onClick={() => move(i, -1)}><ArrowUp size={18} /></button>
                <button type="button" aria-label={"Move block " + (i + 1) + " down"} disabled={i === draft.blocks.length - 1} onClick={() => move(i, 1)}><ArrowDown size={18} /></button>
                <button type="button" aria-label={"Remove block " + (i + 1)} disabled={draft.blocks.length <= UX_COUNTS.minBlocks}
                  onClick={() => blocks(draft.blocks.filter((_, index) => index !== i))}><Trash2 size={17} /></button></>}
              </div>
              {!fixedLayout && <label>Block type<select value={block.type} onChange={event => update(i, {
                type: event.target.value as WireframeBlockType, items: [], control: "auto", required: false, calculation: undefined,
              })}>
                {WIREFRAME_BLOCK_TYPES.map(type => <option key={type} value={type}>{type === "cta" ? "Action button" : type.replace("-", " ")}</option>)}
              </select></label>}
              <label>Label<input required value={block.label} maxLength={UX_TEXT_LIMITS.block.label}
                onChange={event => update(i, { label: event.target.value })} /></label>
              <label>Design note<textarea required rows={2} value={block.annotation} maxLength={UX_TEXT_LIMITS.block.annotation}
                onChange={event => update(i, { annotation: event.target.value })} /></label>
              {!fixedLayout && block.type === "hero" && <FormulaEditor value={block.calculation} change={calculation => update(i, { calculation })} />}
              <ExampleEditor layout={draft.layout} block={block} update={change => update(i, change)} />
            </fieldset>
          ))}
          {!fixedLayout && draft.blocks.length < UX_COUNTS.maxBlocks &&
            <button className={styles.editLink} type="button" onClick={() => blocks([...draft.blocks, { type: "list", label: "", annotation: "" }])}>
              <Plus size={17} /> Add block
            </button>}
          {onRemove && (removing ? <div className={styles.savedRow}>
            <p>Remove this screen from the current plan?</p>
            <button type="button" className={styles.editLink} onClick={() => setRemoving(false)}>Keep screen</button>
            <button type="button" className={styles.editLink} onClick={() => {
              dialog.current?.close();
              onRemove();
            }}>Confirm removal</button>
          </div> : <button type="button" className={styles.editLink} onClick={() => setRemoving(true)}>
            <Trash2 size={16} /> Remove screen
          </button>)}
          <footer>
            {error && <p role="alert">{error}</p>}
            <button type="button" className={styles.editLink} onClick={() => dialog.current?.close()}>Cancel</button>
            <Button type="submit">{screen ? "Save changes" : "Add to plan"}</Button>
          </footer>
        </form>
      </dialog>
    </>
  );
}
