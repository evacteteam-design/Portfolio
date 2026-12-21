"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { isSavedPlan, PlanLibrary } from "./PlanLibrary";
import { BriefLoadingScene } from "@/components/BriefLoadingScene";
import { BriefComposer, type BriefRequest } from "./BriefComposer";
import { BriefPreview } from "./BriefPreview";
import { BriefReader } from "./BriefReader";
import { briefIssue, type BriefIssue } from "@/lib/brief-presentation";
import { receiptTrial, sampleBrief } from "@/lib/sample-brief";
import { isUXArchitectureResponse, type UXArchitectureResponse } from "@/types/ux-architect";
import styles from "./ux-brief.module.css";

type View = "editor" | "loading" | "sample" | "result";

// Gutters match the fixed navbar so the full-width layout lines up with it.
const pageFrame = "mx-auto w-full max-w-[var(--max-w)] px-4 sm:px-6 md:px-14";

export function UXArchitectPage({ visitorLimit }: { visitorLimit: number }) {
  const [view, setView] = useState<View>("editor");
  const [result, setResult] = useState<UXArchitectureResponse | null>(null);
  const [drafts, setDrafts] = useState<UXArchitectureResponse[]>([]);
  const [sample, setSample] = useState(sampleBrief);
  const [error, setError] = useState<BriefIssue | null>(null);
  const [completedRuns, setCompletedRuns] = useState(0);
  const workspace = useRef<HTMLDivElement>(null);
  const sampleButtonRef = useRef<HTMLButtonElement>(null);
  const [updates, setUpdates] = useState(true);
  const [trial, setTrial] = useState(receiptTrial);
  const [draftKey, setDraftKey] = useState(0);
  const [startingProblem, setStartingProblem] = useState("");
  const lastView = useRef(view);
  const editing = view === "editor";
  const brief = view === "sample" ? (updates ? sample : trial) : result;

  useEffect(() => {
    function followLink() {
      if (window.location.hash === "#sample-brief") setView("sample");
      if (window.location.hash === "#start-brief") setView(current => current === "loading" ? current : "editor");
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
    const target = editing
      ? error ? root.querySelector<HTMLElement>('[role="alert"]')
        : previous === "sample" ? sampleButtonRef.current : root.querySelector("textarea")
      : root.querySelector<HTMLElement>("#brief-title, [data-loading]");
    target?.focus({ preventScroll: true });
    if (editing && target && error) {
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
    if (!editing) return;
    setError(null);
    setView("loading");
    try {
      const response = await fetch("/api/generate-ux", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
        signal: AbortSignal.timeout(70_000),
      });
      if (!response.ok) {
        setError(briefIssue(response.status, response.headers.get("Retry-After")));
        setView("editor");
        return;
      }
      const payload: unknown = await response.json().catch(() => null);
      if (typeof payload !== "object" || payload === null || !("result" in payload) ||
          !isUXArchitectureResponse(payload.result)) {
        setError(briefIssue(502));
        setView("editor");
        return;
      }
      showPlan(payload.result);
    } catch (cause) {
      setError(briefIssue(cause instanceof DOMException && cause.name === "TimeoutError" ? 504 : 0));
      setView("editor");
    } finally {
      setCompletedRuns(runs => runs + 1);
    }
  }

  function loadSample() {
    setError(null);
    setView("sample");
  }

  function returnToEditor() {
    if (window.location.hash === "#sample-brief") {
      window.history.replaceState(window.history.state, "", "#start-brief");
    }
    setView("editor");
  }

  function openPlan(plan: UXArchitectureResponse) {
    setError(null);
    setStartingProblem(plan.decision.problem);
    setDraftKey(value => value + 1);
    showPlan(plan);
    if (window.location.hash === "#sample-brief") window.history.replaceState(window.history.state, "", "#start-brief");
    if (view === "result") window.scrollTo({ top: 0, behavior: "instant" });
  }

  return (
    <div className="av-root min-h-screen bg-[var(--av-color-surface)]" id="start-brief">
      <div className={styles.masthead}>
        <div className={pageFrame}>
          <div className={styles.bar}>
            <h1>Product <em>Planner</em></h1>
            {view !== "loading" && <PlanLibrary data={editing ? null : brief}
              drafts={result && view !== "result" ? [result, ...drafts] : drafts} onOpen={openPlan} />}
          </div>
          {editing && <p>Describe a problem. Get one change to try, another option and a way to test it.</p>}
        </div>
      </div>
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
          <BriefPreview onOpen={loadSample} buttonRef={sampleButtonRef} />
        </div>
        {view === "loading" && (
          <div className={`@container/brief ${styles.loading}`} data-loading="" tabIndex={-1}>
            <BriefLoadingScene run={completedRuns} />
          </div>
        )}
        {(view === "result" || view === "sample") && brief && (
          <div className={`@container/brief ${styles.report}`}>
            <BriefReader key={view === "sample" ? "sample" : draftKey} data={brief}
              onChange={view === "sample" ? (updates ? setSample : setTrial) : setResult}
              onToggle={() => setUpdates(value => !value)}
              onNew={() => { setStartingProblem(""); setDraftKey(key => key + 1); returnToEditor(); }}
              sample={view === "sample"} onBack={returnToEditor} />
          </div>
        )}
      </div>
      <div className={`${pageFrame} ${styles.credit}`}>
        Designed and built by Akhil Vanga. <Link href="/#product-ownership">How I built Planner</Link>
      </div>
    </div>
  );
}
