import { useEffect, useRef, useState } from "react";
import { Button, IconButton, SelectField, TextArea, TextField } from "@akhil-vanga/design-system";
import { Plus, Trash2, X } from "lucide-react";
import {
  componentKinds, componentLimits, isSystemDesign, linkLimits, maxComponents, maxLinks, resourceStates,
  type SystemDesign, type SystemComponent, type SystemLink,
} from "@/types/system-design";
import styles from "./system-design.module.css";

export function SystemEditor({ system, focus, close, save }: {
  system: SystemDesign; focus: string; close: () => void; save: (next: SystemDesign) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(system);
  const [selected, select] = useState(focus);
  const node = draft.nodes.find(n => n.id === selected) ?? draft.nodes[0];
  const [error, setError] = useState("");
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  function update(change: Partial<SystemDesign>) {
    setDraft({ ...draft, ...change });
    setError("");
  }
  function editNode(change: Partial<SystemComponent>) {
    update({ nodes: draft.nodes.map(n => n === node ? { ...n, ...change } : n) });
  }
  function editLink(index: number, change: Partial<SystemLink>) {
    update({ links: draft.links.map((l,i) => i === index ? { ...l, ...change } : l) });
  }
  function addNode() {
    let i = 1;
    while (draft.nodes.some(n => n.id === "step" + i || n.label === "New component " + i)) i++;
    const id = "step" + i;
    update({
      nodes: [...draft.nodes, { id, kind: "service", label: "New component " + i, status: "Add", purpose: "", implementation: "", tradeoff: "" }],
      links: [...draft.links, { from: node.id, to: id, action: "", detail: "", recovery: "" }],
    });
    select(id);
  }
  function submit() {
    if (!draft.title.trim() || !draft.summary.trim() || draft.assumptions.some(v => !v.trim())) {
      setError("Give the diagram a title, explain the design and complete each assumption.");
    } else if (draft.nodes.some(n => !n.label.trim() || !n.purpose.trim() || !n.implementation.trim() || !n.tradeoff.trim())) {
      const empty = draft.nodes.find(n => !n.label.trim() || !n.purpose.trim() || !n.implementation.trim() || !n.tradeoff.trim())!;
      select(empty.id);
      setError("Complete each field for the selected component.");
    } else if (draft.links.some(l => !l.action.trim() || !l.detail.trim() || !l.recovery.trim())) {
      setError("Open each new connection and describe the action, transfer and recovery.");
    } else if (!isSystemDesign(draft)) {
      setError("Use distinct names and connect every component to the rest of the diagram. Check for duplicate connections or links to the same component.");
    } else save(draft);
  }
  const options = draft.nodes.map(n => <option value={n.id} key={n.id}>{n.label || n.id}</option>);
  return <dialog className={styles.editor} ref={dialog} data-lenis-prevent="" aria-label="Edit system design" onCancel={close}>
    <header><h3>Edit system design</h3><IconButton label="Close editor" variant="ghost" onClick={close}><X size={18} /></IconButton></header>
    <div className={styles.fields}>
      <TextField label="Diagram title" maxLength={90} value={draft.title} onChange={e => update({ title:e.target.value })} />
      <TextArea label="Why this design" maxLength={300} value={draft.summary} onChange={e => update({ summary:e.target.value })} />
      <div className={styles.buttons}>
        <h4>Components</h4>
        <Button variant="ghost" size="sm" disabled={draft.nodes.length >= maxComponents || draft.links.length >= maxLinks} onClick={addNode}><Plus size={16}/>Add component</Button>
      </div>
      <SelectField label="Edit component" value={node.id} onChange={e => select(e.target.value)}>{options}</SelectField>
      <TextField label="Name" maxLength={componentLimits.label} value={node.label} onChange={e=>editNode({ label:e.target.value })}/>
      <div className={styles.pair}>
        <SelectField label="Type" value={node.kind} onChange={e=>editNode({ kind: e.target.value as SystemComponent["kind"] })}>
          {componentKinds.map(k=><option value={k} key={k}>{k[0].toUpperCase()+k.slice(1)}</option>)}
        </SelectField>
        <SelectField label="Resource" value={node.status} onChange={e=>editNode({ status:e.target.value as SystemComponent["status"] })}>
          {resourceStates.map(k=><option key={k}>{k}</option>)}
        </SelectField>
      </div>
      {(["purpose","implementation","tradeoff"] as const).map(k=><TextArea key={k} label={{purpose:"Purpose",implementation:"Implementation",tradeoff:"Trade-off"}[k]}
        maxLength={componentLimits[k]} value={node[k]} onChange={e=>editNode({ [k]:e.target.value })} />)}
      <Button variant="ghost" size="sm" disabled={draft.nodes.length<=2} onClick={()=>{
        const nodes=draft.nodes.filter(n=>n!==node);
        select(nodes[0].id);
        update({nodes,links:draft.links.filter(l=>l.from!==node.id&&l.to!==node.id)});
      }}><Trash2 size={15}/>Remove component and its connections</Button>
      <div className={styles.buttons}><h4>Connections</h4>
        <Button variant="ghost" size="sm" disabled={draft.links.length>=maxLinks} onClick={()=>update({links:[...draft.links,
          {from:node.id,to:draft.nodes.find(n=>n!==node)!.id,action:"",detail:"",recovery:""}]})}><Plus size={15}/>Add connection</Button>
      </div>
      {draft.links.map((l,i)=><details key={i} open={i >= system.links.length || undefined}>
        <summary>{i+1}. {l.action || "New connection"}</summary>
        <div className={styles.fields}>
          <div className={styles.pair}>
            <SelectField label="From" value={l.from} onChange={e=>editLink(i,{from:e.target.value})}>{options}</SelectField>
            <SelectField label="To" value={l.to} onChange={e=>editLink(i,{to:e.target.value})}>{options}</SelectField>
          </div>
          <TextField label="Action" maxLength={linkLimits.action} value={l.action} onChange={e=>editLink(i,{action:e.target.value})}/>
          <TextArea label="Data transfer" maxLength={linkLimits.detail} value={l.detail} onChange={e=>editLink(i,{detail:e.target.value})}/>
          <TextArea label="Recovery" maxLength={linkLimits.recovery} value={l.recovery} onChange={e=>editLink(i,{recovery:e.target.value})}/>
          <Button size="sm" variant="ghost" onClick={()=>update({links:draft.links.filter((_,j)=>i!==j)})}>Remove connection</Button>
        </div>
      </details>)}
      {draft.assumptions.map((v,i)=><TextArea key={i} label={"Assumption "+(i+1)} value={v} maxLength={200} onChange={e=>update({assumptions:draft.assumptions.map((a,j)=>i===j?e.target.value:a)})}/>)}
    </div>
    <footer>{error && <p role="alert">{error}</p>}<Button variant="ghost" onClick={close}>Cancel</Button><Button onClick={submit}>Save changes</Button></footer>
  </dialog>;
}
