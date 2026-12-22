"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Check, ChevronDown, Laptop, RotateCcw } from "lucide-react";
import { Button } from "@akhil-vanga/design-system";
import { checkStep, fieldKey, selectedItem, updateAnswer, type Answers } from "@/lib/prototype";
import { laptopPlan } from "@/lib/sample-workflows";
import { PrototypeSelection } from "./PrototypeSelection";
import css from "./design-system-story.module.css";

// Start on the manager's step of the existing sample with a device selected.
const step = 1;
const review = laptopPlan.wireframes[step];
const device = review.blocks.findIndex(block => block.control === "choice");
const consent = review.blocks.findIndex(block => block.control === "check");
const action = review.blocks.find(block => block.type === "cta")!;
const initial = { [fieldKey(step, device)]: "0" };

function ApprovalDemo() {
  const [answers, setAnswers] = useState<Answers>(initial);
  const [stage, setStage] = useState<"initial" | "changed" | "approved">("initial");
  const model = selectedItem(review.blocks[device], answers[fieldKey(step, device)]);
  const confirmed = !!answers[fieldKey(step, consent)];
  const approved = stage === "approved";
  const ready = !checkStep(laptopPlan.wireframes, step, answers);

  function field(index: number) {
    const value = answers[fieldKey(step, index)] ?? "";
    return <PrototypeSelection block={review.blocks[index]} value={value} onChange={next => {
      setStage(index === device && confirmed ? "changed" : "initial");
      setAnswers(updateAnswer(answers, review, step, index, next));
    }} />;
  }

  return (
    <div className={css.blueprint}>
      <section className={css.demo} aria-labelledby="demo-title">
        <div className={css.demoHeading}>
          <Laptop aria-hidden="true" size={21} />
          <h2 id="demo-title">Laptop approval demo</h2>
          <button type="button" onClick={() => { setStage("initial"); setAnswers(initial); }}>
            <RotateCcw size={15} aria-hidden="true" /> Reset
          </button>
        </div>
        <div className={css.control}>
          {field(device)}
          <a data-native-scroll="" href="#select">Select</a>
        </div>
        <div className={css.control}>
          {field(consent)}
          <a data-native-scroll="" href="#checkbox">Checkbox</a>
        </div>
        <div className={css.control}>
          <Button type="button" disabled={!ready || approved} onClick={() => setStage("approved")}>
            {approved ? <><Check size={18} aria-hidden="true" /> Approved in demo</> : action.label}
          </Button>
          <a data-native-scroll="" href="#button">Button</a>
        </div>
        <p role="status" className={css.instruction}>
          {approved ? `You approved the ${model?.label} laptop. Nothing was sent to IT.`
            : !model ? "Choose a laptop before you approve the request."
            : confirmed ? "Now switch laptops and watch the checkbox."
            : stage === "changed" ? "The model changed, so the manager needs to approve it again."
            : "Check the box, then switch to the other laptop."}
        </p>
      </section>
    </div>
  );
}

function Decisions() {
  return (
    <div className={css.decisions}>
      <details open>
        <summary>What happens if the order changes? <ChevronDown aria-hidden="true" /></summary>
        <p>
          A manager approves a standard laptop. Someone switches it to a more expensive model.
          If the box stays checked, IT could order a laptop the manager never approved.
        </p>
        <p>
          I made Planner ask for approval again when the model changes. It also clears the old
          order reference so IT can’t accidentally reuse it for a different laptop.
        </p>
      </details>
      <details>
        <summary>How I kept a wide table readable <ChevronDown aria-hidden="true" /></summary>
        <p>
          My homepage table has three columns. The same component handles 15 in the catalog.
          On a phone, squeezing all 15 into view would make even short names hard to read.
        </p>
        <p>
          I kept the ID visible as you scroll sideways so you can trace a value back to its row.
          If you only need engineers, filter by role. If you need to compare all teams, sort by role,
          then by status. I numbered the arrows to show which column takes priority.
        </p>
        <a className={css.tableLink} data-native-scroll="" href="#data-table">
          Try the 15-column table <ArrowDown size={17} aria-hidden="true" />
        </a>
      </details>
      <details>
        <summary>How I choose between similar controls <ChevronDown aria-hidden="true" /></summary>
        <ul>
          <li>Use a <a href="#select">select</a> for a short list of laptop models.
            Use a <a href="#combobox">combobox</a> when people need to type part of a name to find a colleague.</li>
          <li>Use a <a href="#modal">dialog</a> for a single decision, like leaving a draft.
            A <a href="#drawer">drawer</a> gives a longer task, like editing a record, more room beside the list.</li>
          <li>A <a href="#toast">toast</a> can confirm that you copied a link.
            If saving fails, keep an <a href="#alert">alert</a> by the form so people can read it and retry.</li>
        </ul>
      </details>
      <details>
        <summary>What I check for accessibility <ChevronDown aria-hidden="true" /></summary>
        <p>
          Try the <a href="#modal">dialog</a> with a keyboard. Open it, Tab through the actions, then press Escape.
          Focus should stay inside while it’s open and return to the trigger when it closes.
          I used the browser’s native dialog for that behavior.
        </p>
        <p>
          For forms, each field needs a label and a clear way to fix mistakes. A screen reader should
          announce the error with the field. The other checks I’d require before release are visible
          focus, sufficient contrast, readable text at higher zoom and comfortable touch targets.
        </p>
      </details>
      <details>
        <summary>How I’d manage changes across a team <ChevronDown aria-hidden="true" /></summary>
        <p>I maintain this library myself. For a team, I’d use three steps.</p>
        <ol>
          <li><strong>Propose.</strong> Show where a control falls short in a real task. Look for another
            product that needs the same change before adding it to the library.</li>
          <li><strong>Review.</strong> Pair a designer with an engineer. Compare the proposed states in the design
            and in code, test keyboard and touch behavior, then try the change in each product that uses it.</li>
          <li><strong>Release.</strong> Document the change with a working example. Once the library reaches 1.0,
            use patch versions for fixes and minor versions for compatible additions. For a breaking change,
            give teams a migration example and a deprecation period before the next major version.</li>
        </ol>
      </details>
    </div>
  );
}

export function DesignSystemStory({ count }: { count: number }) {
  return (
    <>
      <header className={css.hero}>
        <div className={css.wrap}>
          <div className={css.intro}>
            <h1>React <em>design system.</em></h1>
            <p>
              I designed and built this library so Product Planner could turn an AI-generated plan into a
              working prototype. Drift and this portfolio use the same controls.
            </p>
            <div className={css.links}>
              <a href="#catalog"><span><span className={css.browse}>Browse </span>{count} components</span> <ArrowDown size={17} aria-hidden="true" /></a>
              <a href="#case-study">Case study <ArrowDown size={17} aria-hidden="true" /></a>
            </div>
          </div>
          <ApprovalDemo />
        </div>
      </header>
      <section id="case-study" aria-labelledby="story-title" tabIndex={-1} className={css.story}>
        <div className={css.wrap}>
          <div className={css.lead}>
            <h2 id="story-title" className="home-title">What belongs in <em>the library?</em></h2>
            <p>
              I wanted people to try different prototypes without having to learn new controls each time.
              In Planner, AI describes the task and the choices. My code picks the matching components
              and connects them into a working screen.
            </p>
            <p>
              I kept keyboard controls, focus and styling in the library. Each product still decides
              what a choice means and when it needs approval.
            </p>
            <Link href="/planner#laptop-prototype">Try the laptop request in Planner <ArrowUpRight aria-hidden="true" size={17} /></Link>
          </div>
          <Decisions />
        </div>
      </section>
    </>
  );
}
