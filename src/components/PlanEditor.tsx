import { useRef, useState } from "react";
import { ArrowUp, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@akhil-vanga/design-system";
import {
  isUXArchitectureResponse, UX_COUNTS as count, UX_TEXT_LIMITS as limits,
  type UXArchitectureResponse, type AdviceStep,
} from "@/types/ux-architect";
import styles from "./brief-reader.module.css";

export interface PlanProps {
  data: UXArchitectureResponse;
  onChange: (next: UXArchitectureResponse) => void;
}

// Work on a detached copy. The report and exports only see a complete, valid edit.
export function PlanEditor({ data, onChange, section }: PlanProps & { section: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<UXArchitectureResponse | null>(null);
  const [error, setError] = useState("");
  function change(edit: () => void) {
    edit();
    if (draft) setDraft({ ...draft });
    setError("");
  }

  function field(label: string, text: string, set: (value: string) => void, max: number = limits.statement) {
    const options = {
      required: true, maxLength: max, value: text,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change(() => set(e.target.value)),
    };
    return <label>{label}{max <= 100 ? <input {...options} /> : <textarea rows={max > 260 ? 4 : 2} {...options} />}</label>;
  }

  function group<T>(title: string, items: T[], minimum: number, maximum: number, create: () => T,
    render: (item: T, index: number) => React.ReactNode, extra?: (item: T, index: number) => React.ReactNode) {
    return <>
      {items.map((item, index) => (
        <fieldset key={index}>
          <div>
            <strong>{title} {index + 1}</strong>
            {extra?.(item, index)}
            {index > 0 && <button type="button" aria-label={`Move ${title} ${index + 1} up`} onClick={() => change(() => {
              [items[index - 1], items[index]] = [item, items[index - 1]];
            })}><ArrowUp size={18} /></button>}
            {items.length > minimum && <button type="button" aria-label={`Remove ${title} ${index + 1}`} onClick={() => change(() => {
              items.splice(index, 1);
            })}><Trash2 size={17} /></button>}
          </div>
          {render(item, index)}
        </fieldset>
      ))}
      {items.length < maximum && <button type="button" className={styles.editLink} onClick={() => change(() => {
        items.push(create());
      })}><Plus size={16} /> Add {title.toLowerCase()}</button>}
    </>;
  }

  function statements(label: string, lines: string[], max: number, min = 1) {
    return group(label, lines, min, max, () => "", (line, i) =>
      field(label, line, value => { lines[i] = value; }));
  }

  function items(label: string, list: AdviceStep[], min: number, max: number, target?: AdviceStep[]) {
    const defer = target === draft?.scope.later;
    return group(label, list, min, max, () => ({ title: "", detail: "" }), item => <>
      {field("Title", item.title, value => { item.title = value; }, limits.adviceStep.title)}
      {field("Reason or detail", item.detail, value => { item.detail = value; })}
    </>, target ? (item, index) => (
      <button type="button" className={styles.shift} disabled={list.length <= min || target.length >= (defer ? count.later : count.now)}
        onClick={() => change(() => { list.splice(index, 1); target.push(item); })}>
        {defer ? "Move to later" : "Move to now"}
      </button>
    ) : undefined);
  }

  function fields(plan: UXArchitectureResponse) {
    const { decision, scope, delivery, quickAnswer, validation } = plan;
    const trialFields = () => <>
      {items("Next step", quickAnswer.steps, count.adviceSteps, count.adviceSteps)}
      {field("Assumption", validation.assumption, value => { validation.assumption = value; }, limits.validation.assumption)}
      {field("How to test it", validation.experiment, value => { validation.experiment = value; }, limits.validation.experiment)}
      {field("What would change the plan", validation.decision, value => { validation.decision = value; }, limits.validation.decision)}
    </>;
    if (section === "Process") return trialFields();
    if (section === "Overview") return <>
      {field("Plan name", plan.projectTitle, value => { plan.projectTitle = value; }, limits.brief.projectTitle)}
      {field("Summary", plan.valueProposition, value => { plan.valueProposition = value; })}
      {field("Problem", decision.problem, value => { decision.problem = value; }, limits.decision.problem)}
      {field("Business goal", decision.objective, value => { decision.objective = value; }, limits.decision.objective)}
      {field("Recommendation", quickAnswer.answer, value => { quickAnswer.answer = value; }, limits.quickAnswer.answer)}
      {field("Alternative", decision.alternative, value => { decision.alternative = value; })}
      {field("Trade-off", decision.tradeoff, value => { decision.tradeoff = value; }, limits.decision.tradeoff)}
      {field("Next step", quickAnswer.steps[0].detail, value => { quickAnswer.steps[0].detail = value; }, limits.adviceStep.detail)}
    </>;
    if (section === "Scope") return <>
      {items("Priority", scope.now, 1, count.now, scope.later)}
      {items("Later item", scope.later, 0, count.later, scope.now)}
      {statements("Dependency", scope.dependencies, count.dependencies)}
    </>;
    if (section === "Delivery") return <>
      {plan.platform !== "No new software" && trialFields()}
      {group("User story", delivery.stories, 1, count.stories, () => ({ story: "", criteria: ["", ""] }), item => <>
        {field("User story", item.story, value => { item.story = value; })}
        {statements("Acceptance criterion", item.criteria, count.criteria, 2)}
      </>)}
      {items("Measure", delivery.metrics, 1, count.metrics)}
      {statements("Risk and response", delivery.risks, count.risks)}
    </>;
    return <>
      {group("User group", plan.personas, 1, count.personas, () => ({
        archetype: "", context: "", primaryGoal: "", coreFrustration: "", keyBehavior: "", techComfort: "",
      }), p => <>
        {field("Group name", p.archetype, value => { p.archetype = value; }, limits.persona.archetype)}
        {field("Context", p.context, value => { p.context = value; })}
        {field("Goal", p.primaryGoal, value => { p.primaryGoal = value; }, limits.persona.primaryGoal)}
        {field("Frustration", p.coreFrustration, value => { p.coreFrustration = value; }, limits.persona.coreFrustration)}
        {field("Behavior", p.keyBehavior, value => { p.keyBehavior = value; }, limits.persona.keyBehavior)}
        {field("Tech comfort", p.techComfort, value => { p.techComfort = value; }, limits.persona.techComfort)}
      </>)}
      {group("Journey stage", plan.journey, 2, count.journeyStages, () => ({
        stageName: "", actor: "", userAction: "", friction: "", uxOpportunity: "", handoff: "",
      }), stage => <>
        {field("Stage name", stage.stageName, value => { stage.stageName = value; }, limits.journeyStage.stageName)}
        {field("Who handles this step?", stage.actor ?? plan.personas[0].archetype, value => {
          stage.actor = value;
          stage.handoff ??= "";
        }, limits.journeyStage.actor)}
        {field("What happens today?", stage.userAction, value => { stage.userAction = value; }, limits.journeyStage.userAction)}
        {field("What gets in the way?", stage.friction, value => { stage.friction = value; }, limits.journeyStage.friction)}
        {field("Proposed change", stage.uxOpportunity, value => { stage.uxOpportunity = value; }, limits.journeyStage.uxOpportunity)}
        {stage.handoff !== undefined || stage.actor !== undefined
          ? field("Who takes over or how does it end?", stage.handoff ?? "", value => { stage.handoff = value; }, limits.journeyStage.handoff)
          : <button type="button" className={styles.editLink} onClick={() => change(() => {
            stage.actor = plan.personas[0].archetype;
            stage.handoff = "";
          })}>Add handoff</button>}
      </>)}
    </>;
  }

  return <>
    <button className={styles.editLink} type="button" onClick={() => {
      setError(""); setDraft(structuredClone(data));
      dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
    }}><Pencil size={15} aria-hidden="true" /> Edit {section.toLowerCase()}</button>
    <dialog ref={dialog} className={styles.dialog} aria-label={"Edit " + section.toLowerCase()} data-lenis-prevent="" onClose={() => setDraft(null)}>
      <header><h3>Edit {section.toLowerCase()}</h3>
        <button type="button" aria-label="Close editor" onClick={() => dialog.current?.close()}><X size={20} /></button>
      </header>
      {draft && <form onSubmit={event => {
        event.preventDefault();
        if (!isUXArchitectureResponse(draft)) {
          setError("Fill in each field and use distinct names for each item.");
          return;
        }
        onChange(structuredClone(draft));
        dialog.current?.close();
      }}>
        <p>Changes appear wherever this information is used. Save the plan to keep a version in this browser.</p>
        {fields(draft)}
        <footer>
          {error && <p role="alert">{error}</p>}
          <button type="button" className={styles.editLink} onClick={() => dialog.current?.close()}>Cancel</button>
          <Button type="submit">Apply changes</Button>
        </footer>
      </form>}
    </dialog>
  </>;
}
