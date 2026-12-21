import { useEffect, useRef, useState } from "react";
import { FolderOpen, Save, Trash2, Upload, X } from "lucide-react";
import { isRecord, isUXArchitectureResponse, type UXArchitectureResponse } from "@/types/ux-architect";
import styles from "./brief-reader.module.css";

interface StoredPlan {
  id: string;
  saved: number;
  data: UXArchitectureResponse;
}

const prefix = "product-planner:v1:";

function readPlans() {
  const plans: StoredPlan[] = [];
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(prefix)) continue;
    const raw = localStorage.getItem(key);
    if (!raw) continue;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (isRecord(parsed) && typeof parsed.saved === "number" && isUXArchitectureResponse(parsed.data)) {
        plans.push({ id: key.slice(prefix.length), saved: parsed.saved, data: parsed.data });
      }
    } catch { /* Keep other plans accessible if one entry is damaged. */ }
  }
  return plans.sort((a, b) => b.saved - a.saved);
}

export function isSavedPlan(data: UXArchitectureResponse) {
  try {
    const raw = JSON.stringify(data);
    return readPlans().some(entry => JSON.stringify(entry.data) === raw);
  } catch {
    return false;
  }
}

export function PlanLibrary({ data, drafts, onOpen }: {
  drafts: UXArchitectureResponse[];
  data: UXArchitectureResponse | null;
  onOpen: (plan: UXArchitectureResponse) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [plans, setPlans] = useState<StoredPlan[]>([]);
  const [removing, setRemoving] = useState("");
  const [unavailable, setUnavailable] = useState(false);
  const [error, setError] = useState("");
  const [failed, setFailed] = useState<UXArchitectureResponse | null>(null);

  function refresh() {
    try {
      setPlans(readPlans());
      setUnavailable(false);
    } catch {
      setUnavailable(true);
    }
  }

  useEffect(() => {
    const frame = requestAnimationFrame(refresh);
    window.addEventListener("storage", refresh);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const savedVersions = new Set(plans.map(plan => JSON.stringify(plan.data)));
  const saved = data && savedVersions.has(JSON.stringify(data));
  const temporary = drafts.filter(plan => !savedVersions.has(JSON.stringify(plan)));
  const total = plans.length + temporary.length;
  function save() {
    if (!data || saved) return;
    try {
      localStorage.setItem(prefix + crypto.randomUUID(), JSON.stringify({ saved: Date.now(), data }));
      refresh();
      setFailed(null);
    } catch { setFailed(data); }
  }

  function open(plan: UXArchitectureResponse) {
    dialog.current?.close();
    onOpen(plan);
  }

  async function importPlan(input: HTMLInputElement) {
    const selected = input.files?.[0];
    input.value = "";
    if (!selected) return;
    try {
      if (selected.size > 256_000) throw new Error();
      const plan: unknown = JSON.parse(await selected.text());
      if (!isUXArchitectureResponse(plan)) throw new Error();
      if (dialog.current?.open) open(plan);
    } catch {
      setError("Choose a JSON plan exported by this version of Planner. Your other plans are safe.");
    }
  }

  return (
    <div className={styles.library}>
      {data && <button type="button" disabled={!!saved} onClick={save} aria-live="polite">
        <Save size={17} aria-hidden="true" /> {saved ? "Saved" : "Save plan"}
      </button>}
      <button type="button" onClick={() => {
        setError(""); setRemoving(""); refresh(); dialog.current?.showModal();
      }}><FolderOpen size={18} aria-hidden="true" /> My plans{total > 0 && " (" + total + ")"}</button>
      {failed && failed === data && <p role="alert">Couldn’t save here. Download JSON to keep your work.</p>}
      <dialog ref={dialog} className={styles.dialog} data-lenis-prevent="" aria-label="My plans">
        <header><h3>My plans</h3>
          <button type="button" aria-label="Close saved plans" onClick={() => dialog.current?.close()}><X size={20} /></button>
        </header>
        <p>Each save keeps a version in this browser on this device. Anyone using this browser profile can see it. Download JSON to move a plan or keep a backup.</p>
        <input ref={file} type="file" hidden accept=".json,application/json" onChange={event => void importPlan(event.currentTarget)} />
        <button type="button" className={styles.editLink} onClick={() => file.current?.click()}><Upload size={16} /> Import JSON</button>
        {error && <p role="alert">{error}</p>}
        {temporary.length > 0 && <>
          <h4 className="mt-3 font-semibold">Unsaved in this tab</h4>
          <p>Open a draft and save it before you reload or leave Planner.</p>
          {temporary.map((draft, index) => <div key={index} className={styles.savedRow}>
            <button type="button" onClick={() => open(draft)}>
              <strong>{draft.projectTitle}</strong>
              <span>{draft.platform} · {draft.decision.problem}</span>
            </button>
          </div>)}
        </>}
        <h4 className="mt-4 font-semibold">Saved on this device</h4>
        {unavailable ? <p>This browser blocked storage. You can still import and download plans.</p> :
          plans.length === 0 && <p>No saved plans yet. Choose Save plan after you create one.</p>}
        {plans.map(plan => <div key={plan.id} className={styles.savedRow}>
          <button type="button" onClick={() => open(plan.data)}>
            <strong>{plan.data.projectTitle}</strong>
            <span>{new Date(plan.saved).toLocaleString()} · {plan.data.platform}</span>
          </button>
          {removing === plan.id ? <>
            <button className={styles.editLink} type="button" onClick={() => setRemoving("")}>Cancel</button>
            <button className={styles.editLink} type="button" onClick={() => {
              try {
                localStorage.removeItem(prefix + plan.id);
                setRemoving("");
                refresh();
              } catch { setError("Couldn’t delete this version."); }
            }}>Delete version</button>
          </> : <button type="button" aria-label={"Remove " + plan.data.projectTitle} onClick={() => setRemoving(plan.id)}><Trash2 size={17} /></button>}
        </div>)}
      </dialog>
    </div>
  );
}
