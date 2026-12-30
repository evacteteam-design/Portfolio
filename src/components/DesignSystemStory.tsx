"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Check, ChevronDown, Laptop, RotateCcw } from "lucide-react";
import { Button, LineChart, SegmentedControl } from "@akhil-vanga/design-system";
import { checkStep, fieldKey, selectedItem, updateAnswer, type Answers } from "@/lib/prototype";
import { laptopPlan } from "@/lib/sample-workflows";
import { PrototypeSelection } from "./PrototypeSelection";
import css from "./design-system-story.module.css";

// Start on the manager's step of the existing sample with a device selected.
const step = 1;
const review = laptopPlan.wireframes[step];
const device = review.blocks.findIndex(block => block.control === "choice");
const consent = review.blocks.findIndex(block => block.control === "check");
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
          <h2 id="demo-title">Laptop approval form</h2>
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
            {approved ? <><Check size={18} aria-hidden="true" /> Approved in demo</> : "Approve laptop"}
          </Button>
          <a data-native-scroll="" href="#button">Button</a>
        </div>
        <p role="status" className={css.instruction}>
          {approved ? `You approved the ${model?.label} laptop in this example. Nothing was sent.`
            : !model ? "Choose a laptop to start the example."
            : confirmed ? "The button is now active. Try changing the laptop model."
            : stage === "changed" ? "The form cleared your approval because you changed the model."
            : "Check the box to enable the button, then change the laptop model."}
        </p>
      </section>
    </div>
  );
}

export const weeklyTasks = [
  { label: "Monday", value: 3 }, { label: "Tuesday", value: 5 },
  { label: "Wednesday", value: 4 }, { label: "Thursday", value: 8 }, { label: "Friday", value: 6 },
];

function ChartStory() {
  const [day, setDay] = useState(0);
  const [version, setVersion] = useState("After");
  return (
    <section className={css.chartStory} aria-labelledby="chart-story-title">
      <h3 id="chart-story-title">Tapping the edges of a chart</h3>
      <p>Planner’s phone preview exposed a problem with narrow charts. Compare the circles around Monday and Friday. They show where you can tap.</p>
      <div className={css.comparison} data-before={version === "Before"}>
        <SegmentedControl label="Compare chart tap areas" options={["Before", "After"]} value={version} onChange={setVersion} />
        <p role="status">
          {version === "Before"
            ? "Part of each tap area fell outside the chart."
            : "I moved the tap areas inward and kept each dot on its date."}
        </p>
        <LineChart title="Tasks completed" data={weeklyTasks} selectedIndex={day} onSelect={setDay} />
        <p role="status">{weeklyTasks[day].label} · {weeklyTasks[day].value} tasks completed</p>
      </div>
      <a href="#line-chart" data-native-scroll="">See the chart in the catalog <ArrowDown size={17} aria-hidden="true" /></a>
    </section>
  );
}

function Decisions() {
  return (
    <div className={css.decisions}>
      <details open>
        <summary>Why changing the laptop clears approval <ChevronDown aria-hidden="true" /></summary>
        <p>
          A manager approves a 14-inch laptop. Someone switches to the 16-inch model.
          If the box stays checked, IT could order a laptop the manager never approved.
        </p>
        <p>
          I made the form clear the <a href="#checkbox">checkbox</a> when the model changes in
          the <a href="#select">dropdown</a>. The <a href="#button">button</a> stays disabled until the
          manager confirms the new choice. Other forms can reuse all three controls without inheriting that rule.
        </p>
        <Link className={css.tableLink} href="/planner#laptop-prototype">See these components in Planner <ArrowUpRight aria-hidden="true" size={17} /></Link>
      </details>
      <details>
        <summary>Keeping wide tables readable <ChevronDown aria-hidden="true" /></summary>
        <p>
          The homepage shows three columns. The catalog uses the same table with 15.
          On a phone, I let the columns scroll sideways and kept the ID in view so you can
          tell which row you’re reading.
        </p>
        <p>
          I numbered the sort arrows to show which column takes priority. Try sorting by Role,
          then Status. People with the same role stay together, sorted by status within that group.
        </p>
        <a className={css.tableLink} data-native-scroll="" href="#data-table">
          Try the 15-column table <ArrowDown size={17} aria-hidden="true" />
        </a>
      </details>
      <details>
        <summary>How I choose between similar controls <ChevronDown aria-hidden="true" /></summary>
        <ul>
          <li>Use a <a href="#select">select</a> for a short list people can scan.
            Use a <a href="#combobox">combobox</a> when typing a few letters is faster than scrolling.</li>
          <li>Use a <a href="#modal">dialog</a> for a single decision, like leaving a draft.
            A <a href="#drawer">drawer</a> gives a longer task, like editing a record, more room beside the list.</li>
          <li>A <a href="#toast">toast</a> can confirm that you copied a link.
            If saving fails, keep an <a href="#alert">alert</a> by the form so people can read it and retry.</li>
        </ul>
      </details>
      <details>
        <summary>What I check for accessibility <ChevronDown aria-hidden="true" /></summary>
        <p>
          Open the <a href="#modal">dialog</a> and press Tab. Focus should move between the controls
          inside the dialog. Press Escape and focus should return to the button that opened it.
        </p>
        <p>
          For a <a href="#text-field">text field</a>, I connect the label, hint and error message to
          the input so screen readers can announce them together. I also check that the focus ring is
          visible and the message stays readable when you zoom in.
        </p>
      </details>
      <details>
        <summary>How I’d review a new component <ChevronDown aria-hidden="true" /></summary>
        <p>I maintain the library myself. On a team, I’d ask three questions before adding a component.</p>
        <ol>
          <li><strong>Do we need it?</strong> Show where an existing component falls short and
            which other screens would benefit from the change.</li>
          <li><strong>Does it work in practice?</strong> Review the design and code together.
            Test each state with a keyboard and on a touch screen.</li>
          <li><strong>Can teams adopt it safely?</strong> Publish a working example and release notes.
            If it replaces an existing component, show how to switch and give teams time to update.</li>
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
              I designed and built reusable components for forms, navigation and data tables.
              Try them here, see when to use each one and copy the React code.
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
            <h2 id="story-title" className="home-title">What belongs in the <em>library?</em></h2>
            <p>
              I fix shared problems in the library so every app gets the change. Rules specific to one task stay in the app.
            </p>
            <ChartStory />
          </div>
          <Decisions />
        </div>
      </section>
    </>
  );
}
