import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@akhil-vanga/design-system";
import {
  UX_COUNTS, UX_TEXT_LIMITS, WIREFRAME_BLOCK_TYPES, isWireframeScreen,
  type WireframeBlock, type WireframeBlockType, type WireframeScreen,
} from "@/types/ux-architect";
import { starterScreen } from "@/lib/working-plan";
import styles from "./brief-reader.module.css";

export function ScreenEditor({ screen, otherNames, onSave, onRemove }: {
  screen?: WireframeScreen;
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
          if (!isWireframeScreen(next)) {
            setError("Give each field a value before saving.");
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
          <p>Name the screen and arrange its content from top to bottom. Save the plan to keep your changes in this browser.</p>
          <label>Screen name<input required value={draft.screenName} maxLength={limits.screenName}
            onChange={event => setDraft({ ...draft, screenName: event.target.value })} /></label>
          <label>What can someone do here?<textarea required rows={2} value={draft.purpose} maxLength={limits.purpose}
            onChange={event => setDraft({ ...draft, purpose: event.target.value })} /></label>
          <label>How can they recover if something goes wrong?<textarea required rows={2} value={draft.recovery} maxLength={limits.recovery}
            onChange={event => setDraft({ ...draft, recovery: event.target.value })} /></label>
          {draft.blocks.map((block, i) => (
            <fieldset key={i} aria-label={"Block " + (i + 1)}>
              <div>
                <strong>Block {i + 1}</strong>
                <button type="button" aria-label={"Move block " + (i + 1) + " up"} disabled={!i} onClick={() => move(i, -1)}><ArrowUp size={18} /></button>
                <button type="button" aria-label={"Move block " + (i + 1) + " down"} disabled={i === draft.blocks.length - 1} onClick={() => move(i, 1)}><ArrowDown size={18} /></button>
                <button type="button" aria-label={"Remove block " + (i + 1)} disabled={draft.blocks.length <= UX_COUNTS.minBlocks}
                  onClick={() => blocks(draft.blocks.filter((_, index) => index !== i))}><Trash2 size={17} /></button>
              </div>
              <label>Block type<select value={block.type} onChange={event => update(i, { type: event.target.value as WireframeBlockType })}>
                {WIREFRAME_BLOCK_TYPES.map(type => <option key={type} value={type}>{type === "cta" ? "Action button" : type.replace("-", " ")}</option>)}
              </select></label>
              <label>Label<input required value={block.label} maxLength={UX_TEXT_LIMITS.block.label}
                onChange={event => update(i, { label: event.target.value })} /></label>
              <label>Design note<textarea required rows={2} value={block.annotation} maxLength={UX_TEXT_LIMITS.block.annotation}
                onChange={event => update(i, { annotation: event.target.value })} /></label>
            </fieldset>
          ))}
          {draft.blocks.length < UX_COUNTS.maxBlocks &&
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
