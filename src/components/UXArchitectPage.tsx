"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, FileDown, Mic } from "lucide-react";
import { BriefLoadingScene } from "@/components/BriefLoadingScene";
import { BriefComposer, type BriefRequest } from "./BriefComposer";
import { BriefPreview } from "./BriefPreview";
import { BriefReader } from "./BriefReader";
import { briefIssue, type BriefIssue } from "@/lib/brief-presentation";
import { sampleBrief } from "@/lib/sample-brief";
import { isUXArchitectureResponse, type UXArchitectureResponse, type UXPlatform } from "@/types/ux-architect";
import styles from "./ux-brief.module.css";

type View = "editor" | "loading" | "sample" | "result";
type Brief = { data: UXArchitectureResponse; platform: UXPlatform };

// Gutters match the fixed navbar so the full-width layout lines up with it.
const pageFrame = "mx-auto w-full max-w-[var(--max-w)] px-4 sm:px-6 md:px-14";

const deliverables = [
  {
    title: "Quick answer",
    detail: "A straight reply to your question or problem, plus three steps to take now.",
    mobileDetail: "An answer and three next steps.",
    visual: (
      <>
        <path d="M12 14h92v42H12z" opacity=".35" />
        <path d="M24 26h46M24 35h68M24 44h54" />
        <circle cx="119" cy="24" r="3" />
        <circle cx="119" cy="35" r="3" />
        <circle cx="119" cy="46" r="3" />
        <path d="M128 24h18M128 35h18M128 46h18" opacity=".5" />
      </>
    ),
  },
  {
    title: "User personas",
    detail: "Three audience hypotheses with goals, frustrations, and behaviors.",
    mobileDetail: "Three audience hypotheses.",
    visual: (
      <>
        <circle cx="80" cy="25" r="11" />
        <path d="M59 60c0-12 9-20 21-20s21 8 21 20" />
        <g opacity=".45">
          <circle cx="33" cy="29" r="8" />
          <path d="M18 57c0-9 6-16 15-16 6 0 11 3 14 8" />
          <circle cx="127" cy="29" r="8" />
          <path d="M142 57c0-9-6-16-15-16-6 0-11 3-14 8" />
        </g>
      </>
    ),
  },
  {
    title: "Journey map",
    detail: "Five stages from first need to repeat use, with friction and opportunities.",
    mobileDetail: "Five stages, friction and opportunities.",
    visual: (
      <>
        <path d="M14 54C36 54 35 24 57 24s23 30 45 30 23-30 44-30" opacity=".55" />
        <circle cx="14" cy="54" r="4" fill="currentColor" />
        <circle cx="48" cy="26" r="4" fill="currentColor" />
        <circle cx="80" cy="39" r="4" fill="currentColor" />
        <circle cx="112" cy="52" r="4" fill="currentColor" />
        <circle cx="146" cy="24" r="4" fill="currentColor" />
      </>
    ),
  },
  {
    title: "Wireframe blueprint",
    detail: "Three annotated key screens framed for the target platform.",
    mobileDetail: "Three annotated key screens.",
    visual: (
      <>
        <rect x="14" y="12" width="38" height="51" rx="3" opacity=".45" />
        <rect x="61" y="12" width="38" height="51" rx="3" />
        <rect x="108" y="12" width="38" height="51" rx="3" opacity=".45" />
        <path d="M20 20h26M20 26h26M20 34h17M67 20h26v12H67zM67 39h26M67 46h20M114 20h26M114 28h26v14h-26zM114 49h17" opacity=".7" />
      </>
    ),
  },
];

export function UXArchitectPage({ visitorLimit }: { visitorLimit: number }) {
  const [view, setView] = useState<View>("editor");
  const [result, setResult] = useState<Brief | null>(null);
  const [error, setError] = useState<BriefIssue | null>(null);
  const [completedRuns, setCompletedRuns] = useState(0);
  const workspace = useRef<HTMLDivElement>(null);
  const sampleButtonRef = useRef<HTMLButtonElement>(null);
  const fromHero = useRef(false);
  const lastView = useRef(view);
  const editing = view === "editor";
  const brief: Brief | null = view === "sample" ? { data: sampleBrief, platform: "Mobile app" } : result;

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
    if (editing && fromHero.current) {
      // The hero link already scrolls to the workspace. Avoid a second jump to the sample button.
      fromHero.current = false;
      root.querySelector("textarea")?.focus({ preventScroll: true });
      return;
    }
    // Only switch focus when changing between composing and reading, never on tab changes.
    const target = editing
      ? error ? root.querySelector<HTMLElement>('[role="alert"]')
        : previous === "sample" ? sampleButtonRef.current : root.querySelector("textarea")
      : root.querySelector<HTMLElement>("#brief-title, [data-loading]");
    target?.focus({ preventScroll: true });
    if (editing && target && (error || previous === "sample")) {
      target.scrollIntoView({ block: "nearest", behavior: "instant" });
    } else if (previous !== "loading") {
      root.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, [view, editing, error]);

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
      setResult({ data: payload.result, platform: request.platform });
      setView("result");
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

  return (
    <div className="av-root min-h-screen bg-[var(--av-color-surface)]">
      <section className="border-b border-white/10 bg-[var(--black)] pb-10 pt-24 text-white sm:pb-16 sm:pt-32">
        <div
          className={`${pageFrame} grid gap-6 sm:gap-10 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] xl:items-center xl:gap-12 2xl:gap-16`}
        >
          <div className="min-w-0">
            <h1 className="max-w-4xl text-4xl leading-tight sm:text-6xl">
              UX Strategy &amp; Wireframe Architect
            </h1>
            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">
              <span className="sm:hidden">
                Describe an idea or problem. Get an answer and a UX brief to explore what to build.
              </span>
              <span className="hidden sm:inline">
                Describe a product idea or a problem you&apos;re working through. Get a direct answer,
                audience hypotheses, a user journey, and wireframe blueprints to help explore what to build.
              </span>
            </p>
            <p className="mt-4 max-w-2xl text-xs leading-relaxed text-white/70 sm:text-sm">
              Independently designed and built by Akhil Vanga.{" "}
              <Link
                href="/#product-ownership"
                className="font-medium text-white underline underline-offset-4 hover:text-[var(--accent-light)]"
              >
                See how I built it.
              </Link>
            </p>
            <a
              href="#start-brief"
              onClick={event => {
                if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                // Smooth scrolling updates the URL without firing hashchange.
                if (view === "sample" || view === "result") {
                  fromHero.current = true;
                  setView("editor");
                }
              }}
              className="mt-6 inline-flex items-center gap-3 border-b border-[var(--accent-light)] pb-2 text-sm font-semibold text-white transition-colors hover:text-[var(--accent-light)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-light)] sm:mt-8"
            >
              Start with an idea <ArrowDown className="size-4 text-[var(--accent-light)]" aria-hidden="true" />
            </a>
          </div>
          <div className="ux-hero-flow relative min-w-0 sm:py-6">
            <div className="relative flex items-center gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-full border border-[var(--accent-light)]/50 text-[var(--accent-light)]">
                <Mic className="size-5" aria-hidden="true" />
              </span>
              <p className="text-base font-medium text-white">Speak or type your idea</p>
              <svg className="ux-hero-flow__wave ml-auto hidden h-8 w-24 text-[var(--accent-light)] sm:block" viewBox="0 0 96 32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                <path d="M2 14v4M9 11v10M16 7v18M23 12v8M30 3v26M37 9v14M44 13v6M51 5v22M58 10v12M65 7v18M72 12v8M79 9v14M86 13v6M93 14v4" />
              </svg>
            </div>
            <div className="relative h-7">
              <span className="absolute left-[21px] top-0 h-[calc(100%+9px)] border-l border-[var(--accent-light)]/40 sm:h-[calc(100%+5px)]" aria-hidden="true" />
            </div>
            <ol
              aria-label="What each brief includes"
              className="ml-[17px] grid grid-cols-1 sm:grid-cols-2 sm:gap-y-8 min-[118.75rem]:grid-cols-4"
            >
              {deliverables.map(({ title, detail, mobileDetail, visual }, index) => (
                <li
                  key={title}
                  className="relative min-w-0"
                >
                  <div className="ux-hero-flow__track absolute inset-y-0 left-0 w-[9px] sm:relative sm:flex sm:h-[9px] sm:w-auto sm:items-center" aria-hidden="true">
                    <span className={`absolute left-1 top-0 h-full w-px bg-white/20 sm:inset-x-0 sm:top-auto sm:h-px sm:w-auto ${index === deliverables.length - 1 ? "hidden sm:block" : ""}`} />
                    <span className="ux-hero-flow__dot absolute left-0 top-1 size-[9px] rounded-full bg-[var(--accent-light)] sm:relative sm:top-auto" />
                  </div>
                  <div className="pb-5 pl-6 pr-4 sm:flex sm:flex-col sm:pb-0 sm:pl-0 sm:pr-6">
                    <svg
                      className="ux-hero-flow__visual mt-3 hidden h-16 w-full max-w-40 text-[var(--accent-light)] sm:order-2 sm:block"
                      viewBox="0 0 160 76"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {visual}
                    </svg>
                    <p className="text-[length:var(--type-size-body-md)] font-semibold text-white sm:order-3 sm:mt-3">{title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-white/60 sm:hidden">{mobileDetail}</p>
                    <p className="mt-2 hidden text-sm leading-relaxed text-white/60 sm:order-4 sm:block">{detail}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-1 flex flex-wrap items-start justify-between gap-x-8 gap-y-2 border-t border-white/15 pt-4 sm:mt-7 sm:gap-y-4 sm:pt-5">
              <div className="flex items-start gap-3">
                <FileDown className="mt-0.5 size-4 shrink-0 text-[var(--accent-light)]" aria-hidden="true" />
                <p className="text-sm text-white/80">
                  Take it with you <span className="text-white/50">/</span> Markdown &amp; JSON
                </p>
              </div>
              <p className="text-xs leading-relaxed text-white/60">
                Test the assumptions with real users.
              </p>
            </div>
          </div>
        </div>
      </section>

      <div id="start-brief" className={`${pageFrame} ${styles.workspace}`} ref={workspace}>
        {/* Preserve the draft and platform while reading, including after a failed retry. */}
        <div className={styles.composer} hidden={!editing}>
          <BriefComposer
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
            <BriefReader {...brief} sample={view === "sample"} onBack={returnToEditor} />
          </div>
        )}
      </div>
    </div>
  );
}
