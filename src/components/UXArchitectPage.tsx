"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { Button } from "@akhil-vanga/design-system";
import { isSavedPlan, PlanLibrary } from "./PlanLibrary";
import { BriefLoadingScene } from "@/components/BriefLoadingScene";
import { BriefComposer, type BriefRequest } from "./BriefComposer";
import { isPlannerReply } from "@/lib/planner-intake";
import { BriefReader } from "./BriefReader";
import { briefIssue, type BriefIssue } from "@/lib/brief-presentation";
import { studioExample, systemExamples } from "@/lib/system-guide";
import { receiptTrial, sampleBrief } from "@/lib/sample-brief";
import { laptopPlan } from "@/lib/sample-workflows";
import { workingPlan } from "@/lib/working-plan";
import { workspaceExamples } from "@/lib/workspace-examples";
import { isUXArchitectureResponse, type UXArchitectureResponse } from "@/types/ux-architect";
import styles from "./ux-brief.module.css";

type View = "editor" | "loading" | "sample" | "result";

const sampleLinks = ["#sample-brief", "#laptop-prototype", "#booking-prototype", ...workspaceExamples.map(e => "#" + e.layout + "-prototype"), ...systemExamples.map(e => e.hash)];
const isSampleLink = () => sampleLinks.includes(window.location.hash);
const featuredSamples = [
  { label: "Refund options", hash: "#sample-brief", hint: "Turn off bank updates to see how the recommendation changes." },
  { label: "Invoice review", hash: "#compare-prototype", hint: "Compare the freight charge with the contract and flag the difference." },
  { label: "Audio to Jira architecture", hash: "#system-design", hint: "Select Human review to see how a draft gets checked before it reaches Jira." },
];

// Gutters match the fixed navbar so the full-width layout lines up with it.
const pageFrame = "mx-auto w-full max-w-[var(--max-w)] px-4 sm:px-6 md:px-14";

function PlannerBuildNotes() {
  return (
    <div className={pageFrame}>
      <details id="inside-planner" className={`${styles.more} ${styles.buildNotes}`} onToggle={event => {
        const section = event.currentTarget;
        if (section.open && section.getBoundingClientRect().bottom > window.innerHeight) {
          section.scrollIntoView({
            block: "nearest",
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
          });
        }
      }}>
        <summary>
          <span>How I built Planner <ChevronDown size={17} aria-hidden="true" /></span>
          <span className={styles.byline}>Designed and built by Akhil Vanga</span>
        </summary>
        <div className={styles.buildStory}>
          <div>
            <h2>Building the editor</h2>
            <p>
              I built Planner with Next.js, React and TypeScript, using my own design system
              and Tailwind CSS. I deployed it on Vercel.
            </p>
            <p>
              I brought dictation, pasted notes and attachments into one editor. It reads
              documents in your browser and checks for personal details before sending text to AI.
            </p>
          </div>
          <div>
            <h2>Turning notes into an editable plan</h2>
            <ul>
              <li><strong>Response rules.</strong> I defined when a short answer is enough
                and when to show a prototype, a system diagram or both.</li>
              <li><strong>AI drafts.</strong> I wrote the prompts and connected Planner to the
                OpenAI Responses API. I gave the model separate fields for what to try first,
                what can wait and how to test the idea.</li>
              <li><strong>Editing.</strong> The server checks the fields it gets back. I mapped
                them to controls so you can move a feature to a later release or revise a test
                without generating the whole plan again.</li>
            </ul>
          </div>
          <div className={styles.safeguards}>
            <p><strong>Handling uncertainty.</strong> I limited Planner to one follow-up question.
              If you’re still unsure, it suggests what to check next.</p>
            <p><strong>Keeping your work.</strong> If the AI service is down or returns an incomplete
              plan, your draft stays intact. You can continue with the built-in guide.</p>
          </div>
        </div>
      </details>
    </div>
  );
}

export function UXArchitectPage({ visitorLimit }: { visitorLimit: number }) {
  const [view, setView] = useState<View>("editor");
  const [result, setResult] = useState<UXArchitectureResponse | null>(null);
  const [drafts, setDrafts] = useState<UXArchitectureResponse[]>([]);
  const [examples, setExamples] = useState(() => [sampleBrief, laptopPlan, studioExample,
    ...workspaceExamples.map(e => workingPlan(e.problem, {}, "Web SaaS", e.title, "", "new")), ...systemExamples.map(e => e.plan)]);
  const [example, setExample] = useState(0);
  const [error, setError] = useState<BriefIssue | null>(null);
  const [completedRuns, setCompletedRuns] = useState(0);
  const workspace = useRef<HTMLDivElement>(null);
  const sampleTrigger = useRef<HTMLAnchorElement | HTMLButtonElement | null>(null);
  const [updates, setUpdates] = useState(true);
  const [trial, setTrial] = useState(receiptTrial);
  const [draftKey, setDraftKey] = useState(0);
  const [startingProblem, setStartingProblem] = useState("");
  const lastView = useRef(view);
  const generation = useRef<AbortController | null>(null);
  useEffect(() => () => generation.current?.abort(), []);
  const editing = view === "editor";
  const trialSelected = example === 0 && !updates;
  const brief = view === "sample" ? (trialSelected ? trial : examples[example]) : result;

  useEffect(() => {
    function followLink() {
      if (isSampleLink()) {
        setExample(sampleLinks.indexOf(window.location.hash));
        setView("sample");
      } else {
        setView(current => current === "sample" ? "editor" : current);
      }
      if (window.location.hash === "#start-brief") setView(current => current === "loading" ? current : "editor");
      if (window.location.hash === "#inside-planner") {
        const notes = document.getElementById("inside-planner");
        if (notes instanceof HTMLDetailsElement) {
          notes.open = true;
          notes.scrollIntoView({ block: "start", behavior: "instant" });
        }
      }
    }
    followLink();
    window.addEventListener("hashchange", followLink);
    return () => window.removeEventListener("hashchange", followLink);
  }, []);

  useLayoutEffect(() => {
    const previous = lastView.current;
    lastView.current = view;
    const root = workspace.current;
    if (!root || previous === view) return;
    // Only switch focus when changing between composing and reading, never on tab changes.
    const opener = previous === "sample" ? sampleTrigger.current : null;
    const target = !editing ? root.querySelector<HTMLElement>("#brief-title, [data-loading]")
      : error ? root.querySelector<HTMLElement>('[role="alert"]')
      : opener?.isConnected ? opener
      : previous === "sample" ? document.querySelector<HTMLElement>('a[href="#sample-brief"]')
      : root.querySelector<HTMLElement>("#ux-idea");
    if (previous === "sample") sampleTrigger.current = null;
    target?.focus({ preventScroll: true });
    if (editing && target && (error || previous === "sample")) {
      target.scrollIntoView({ block: "nearest", behavior: "instant" });
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [view, editing, error]);

  function showPlan(plan: UXArchitectureResponse) {
    // Changing projects must not overwrite an unsaved version. Only Save plan writes to disk.
    const archive = result && !isSavedPlan(result) ? [result, ...drafts] : drafts;
    const seen = new Set([JSON.stringify(plan)]);
    setDrafts(archive.filter(draft => {
      const key = JSON.stringify(draft);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }));
    setError(null);
    setResult(plan);
    setView("result");
  }

  async function requestBrief(request: BriefRequest) {
    if (!editing || generation.current) return;
    const controller = new AbortController();
    generation.current = controller;
    // The server has up to 180s including verification. Allow transport overhead.
    const deadline = AbortSignal.timeout(195_000);
    setError(null);
    setView("loading");
    try {
      const response = await fetch("/api/generate-ux", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
        signal: AbortSignal.any([controller.signal, deadline]),
      });
      if (!response.ok) {
        const failure = response.headers.get("X-Planner-Error");
        setError(failure === "output_limit"
          ? { title: "The answer was cut short", detail: "Your draft is still here. Try one part of the task at a time or use the built-in guide." }
          : failure === "invalid_plan"
          ? { title: "Planner couldn’t verify the answer", detail: "Your draft is still here. Try again or use the built-in guide." }
          : briefIssue(response.status, response.headers.get("Retry-After")));
        setView("editor");
        return;
      }
      const payload: unknown = await response.json().catch(error => {
        if (controller.signal.aborted || deadline.aborted) throw error;
        return null;
      });
      if (controller.signal.aborted) return;
      if (payload && typeof payload === "object" && "reply" in payload && isPlannerReply(payload.reply)) {
        setView("editor");
        return payload.reply;
      }
      if (typeof payload !== "object" || payload === null || !("result" in payload) ||
          !isUXArchitectureResponse(payload.result)) {
        setError(briefIssue(502));
        setView("editor");
        return;
      }
      showPlan(payload.result);
      return null;
    } catch (cause) {
      if (!controller.signal.aborted) setError(briefIssue(deadline.aborted || (cause instanceof DOMException && cause.name === "TimeoutError") ? 504 : 0));
      setView("editor");
    } finally {
      generation.current = null;
      setCompletedRuns(runs => runs + 1);
    }
  }

  function loadSample(event: React.MouseEvent<HTMLButtonElement | HTMLAnchorElement>) {
    if (event.currentTarget instanceof HTMLAnchorElement &&
        (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
    sampleTrigger.current = event.currentTarget;
    setError(null);
    if (event.currentTarget instanceof HTMLButtonElement) window.location.hash = "#sample-brief";
  }

  function switchSample(index: number) {
    // Keep the selected demo shareable without adding a history entry per menu choice.
    window.history.replaceState(window.history.state, "", sampleLinks[index]);
    setExample(index);
  }

  function returnToEditor() {
    if (isSampleLink()) {
      if (sampleTrigger.current) {
        window.history.back();
        return;
      }
      window.history.replaceState(window.history.state, "", "#start-brief");
    }
    setView("editor");
  }

  function openPlan(plan: UXArchitectureResponse) {
    setError(null);
    setStartingProblem(plan.decision.problem);
    setDraftKey(value => value + 1);
    showPlan(plan);
    if (isSampleLink()) window.history.replaceState(window.history.state, "", "#start-brief");
    if (view === "result") window.scrollTo({ top: 0, behavior: "instant" });
  }

  return (
    <div className="av-root min-h-screen bg-[var(--av-color-surface)]" id="start-brief">
      <header className={styles.masthead}>
        <div className={pageFrame}>
          <div className={styles.bar}>
            <h1>Product <em>Planner</em></h1>
            {view !== "loading" && <PlanLibrary data={editing ? null : brief}
              drafts={result && view !== "result" ? [result, ...drafts] : drafts} onOpen={openPlan} />}
          </div>
          <div className={styles.pitch} hidden={!editing}>
            <p className={styles.promise}>What’s worth trying first?</p>
            <p>
              Bring a problem and the tools you use. Planner helps product owners and teams compare options, try a prototype or map how systems connect.
            </p>
            <div className={styles.samples} role="group" aria-label="Explore sample plans">
              <span>Try a sample</span>
              {featuredSamples.map(({ label, hash }) => (
                <a className={styles.sampleAction} key={hash} href={hash} onClick={loadSample}>
                  {label} <ArrowUpRight size={16} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </header>
      <div className={`${pageFrame} ${styles.workspace}`} ref={workspace}>
        {/* Preserve the draft and platform while reading, including after a failed retry. */}
        <div className={styles.composer} hidden={!editing}>
          <BriefComposer
            key={draftKey}
            initialProblem={startingProblem}
            onManual={showPlan}
            active={editing}
            onGenerate={requestBrief}
            visitorLimit={visitorLimit}
            error={error}
            clearError={() => setError(null)}
            openSample={loadSample}
            onReturn={result ? () => setView("result") : undefined}
          />
        </div>
        {view === "loading" && (
          <div className={`@container/brief ${styles.loading}`} data-loading="" tabIndex={-1}>
            <BriefLoadingScene run={completedRuns} />
            <div className="flex justify-center">
              <Button variant="secondary" onClick={() => generation.current?.abort()}>Stop and return to draft</Button>
            </div>
          </div>
        )}
        {(view === "result" || view === "sample") && brief && (
          <div className={`@container/brief ${styles.report}`}>
            <BriefReader key={view === "sample" ? "sample" : draftKey} data={brief}
              onChange={view !== "sample" ? setResult : trialSelected ? setTrial :
                plan => setExamples(previous => previous.map((item, i) => i === example ? plan : item))}
              example={example} onExample={switchSample}
              sampleHint={trialSelected ? "Turn bank updates back on to compare the tracker with the email." :
                featuredSamples.find(item => item.hash === sampleLinks[example])?.hint}
              onToggle={() => setUpdates(value => !value)}
              onNew={() => { setStartingProblem(""); setDraftKey(key => key + 1); returnToEditor(); }}
              sample={view === "sample"} onBack={returnToEditor} />
          </div>
        )}
      </div>
      <PlannerBuildNotes />
    </div>
  );
}
