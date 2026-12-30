"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Copy, RotateCcw } from "lucide-react";
import { Button, SegmentedControl, TextArea } from "@akhil-vanga/design-system";
import { decisions, type View } from "../lib/component-policy";
import registry from "../lib/component-registry.json";
import { patterns } from "./playground-examples";
import { isView } from "../lib/playground";
import { exportView } from "../lib/playground-code";
import { isPlannerReply } from "../lib/planner-intake";
import { TurnstileChallenge } from "./TurnstileChallenge";
import { PlaygroundPreview } from "./PlaygroundPreview";
import css from "./playground.module.css";

const verify = process.env.NODE_ENV === "production";
const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";
const panels = ["Preview", "Decisions", "Checks", "Code"];

function ExampleCode({ file }: { file: string }) {
  const [files, setFiles] = useState<Record<string, string>>();
  const [active, setActive] = useState(file);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    fetch("/design-system/examples.json", { signal: request.signal })
      .then(response => response.json())
      .then(data => {
        if (!data[file] || !data["examples.module.css"]) throw Error();
        setFiles(data);
      })
      .catch(() => { if (!request.signal.aborted) setFailed(true); });
    return () => request.abort();
  }, [file]);
  if (!files) return <p role="status">{failed ? "Couldn’t load the example. Reopen Code to try again." : "Loading example…"}</p>;
  return <div className={css.checks}>
    <p>Save both files together. Import the library stylesheet and wrap the example in an av-root element.</p>
    <SegmentedControl label="Source file" options={[file, "examples.module.css"]} value={active} onChange={setActive} />
    <Code key={active} code={files[active]} label={active} />
  </div>;
}

function Code({ code, label = "React code" }: { code: string; label?: string }) {
  const [notice, setNotice] = useState("");
  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(code);
            setNotice("Copied.");
          } catch {
            setNotice("Select the code below to copy it manually.");
          }
        }}
      >
        <Copy size={16} aria-hidden /> Copy {label}
      </Button>
      <p role="status">{notice}</p>
      {label === "React code" && <p>Starter code for the fields, data and validation. Requires the React library.</p>}
      <pre tabIndex={0} aria-label={label}>
        <code>{code}</code>
      </pre>
    </>
  );
}

function Checks({ target }: { target: React.RefObject<HTMLDivElement | null> }) {
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState("");
  const [issues, setIssues] = useState<string[]>([]);
  async function run() {
    if (!target.current) return;
    setRunning(true);
    setIssues([]);
    setMessage("Checking the visible preview…");
    try {
      const axe = (await import("axe-core")).default;
      if (!target.current) return;
      const results = await axe.run(target.current, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
      });
      setMessage(
        `Last scan · ${results.passes.length} rules passed, ${results.violations.length} failed, ${results.incomplete.length} ${results.incomplete.length === 1 ? "needs" : "need"} review.`,
      );
      setIssues([...results.violations, ...results.incomplete].map((r) => r.help));
    } catch {
      setMessage("The scan couldn’t finish. Try again.");
    } finally {
      setRunning(false);
    }
  }
  return (
    <div className={css.checks}>
      <p>
        Scan the current preview with axe. Then try completing it with a keyboard. Automated checks catch only
        some accessibility issues.
      </p>
      <Button variant="secondary" size="sm" disabled={running} onClick={run}>
        Run accessibility check
      </Button>
      <p role="status">{message}</p>
      {issues.length > 0 && (
        <ul>
          {issues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

const subscribe = () => () => {};

export function DesignPlayground() {
  // Prevent a native form submission or lost input before React attaches the handlers.
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const [screen, setScreen] = useState<number | View>(0);
  const [prompt, setPrompt] = useState(patterns[0].prompt);
  const example = typeof screen === "number" ? patterns[screen] : null;
  const [panel, setPanel] = useState("Preview");
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [token, setToken] = useState("");
  const [attempt, setAttempt] = useState(0);
  const controller = useRef<AbortController | null>(null);
  const output = useRef<HTMLDivElement>(null);
  const target = useRef<HTMLDivElement>(null);
  useEffect(() => () => controller.current?.abort(), []);

  function show(next: number | View) {
    setScreen(next);
    setVersion((n) => n + 1);
    setPanel("Preview");
    setError("");
  }
  async function generate(event: FormEvent) {
    event.preventDefault();
    if (busy || !prompt.trim() || (verify && !token)) return;
    const request = new AbortController();
    controller.current = request;
    const timeout = setTimeout(() => request.abort(), 115000);
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/generate-ux", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea: prompt.trim(), playground: true, turnstileToken: token }),
        signal: request.signal,
      });
      if (!res.ok) {
        setError(
          res.status === 429
            ? "The daily limit is reached. You can still try the examples."
            : res.status === 403
              ? "Verify your request and try again."
              : "AI is unavailable right now. Your draft is here and the examples still work.",
        );
        return;
      }
      const data = await res.json();
      if (isPlannerReply(data?.reply)) {
        setError(data.reply.answer + " " + data.reply.next);
        return;
      }
      if (!isView(data?.view)) throw Error();
      show(data.view);
      output.current?.focus({ preventScroll: true });
      output.current?.scrollIntoView({ block: "nearest" });
    } catch {
      setError(
        "The preview couldn’t be generated. Try one screen with a specific task. Your last preview is still here.",
      );
    } finally {
      clearTimeout(timeout);
      setBusy(false);
      setToken("");
      setAttempt((n) => n + 1);
    }
  }

  const choices = typeof screen === "number" ? patterns[screen].choices : decisions(screen);
  return (
    <section id="playground" aria-labelledby="playground-title" className={css.section} tabIndex={-1}>
      <div className={css.wrap}>
        <div className={css.intro}>
          <h2 className="home-title" id="playground-title">
            AI <em>playground.</em>
          </h2>
          <p>Try a working example or generate a first draft of your own.</p>
          <div role="group" aria-label="Working examples" className={css.examples}>
            {patterns.map(({ name, prompt }, index) => (
              <button
                disabled={!ready || busy}
                type="button"
                key={name}
                aria-pressed={index === screen}
                onClick={() => {
                  setPrompt(prompt);
                  show(index);
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <a className={css.jump} href="#describe-screen">Describe your own screen <ArrowDown size={16} aria-hidden /></a>
        </div>
        <div
          id="screen-preview"
          ref={output}
          tabIndex={-1}
          className={css.output}
          aria-label="Screen playground"
          role="region"
        >
          <div className={css.tools}>
            <SegmentedControl label="Inspect screen" options={panels} value={panel} onChange={setPanel} />
            <button
              type="button"
              aria-label="Reset preview"
              title="Reset preview"
              onClick={() => show(screen)}
            >
              <RotateCcw aria-hidden size={18} />
            </button>
          </div>
          <div className={css.body}>
            <p className={css.note} aria-live="polite">
              {example ? example.name + " example" : "AI-generated screen"} · Sample data only
            </p>
            {panel === "Checks" && <Checks key={version} target={target} />}
            <div ref={target} hidden={panel !== "Preview" && panel !== "Checks"}>
              {typeof screen === "number" ? example && <example.Screen key={version} /> : <PlaygroundPreview key={version} view={screen} />}
            </div>
            {panel === "Decisions" && (
              <dl className={css.list}>
                {choices.map(({ label, component, reason }, i) => (
                  <div key={i}>
                    <dt>
                      {label} <a href={"#" + registry[component].id}>{component}</a>
                    </dt>
                    <dd>{reason}</dd>
                  </div>
                ))}
              </dl>
            )}
            {panel === "Code" && (typeof screen === "number" ? <ExampleCode file={patterns[screen].file} /> : <Code code={exportView(screen)} />)}
          </div>
        </div>
        <div className={css.compose} id="describe-screen">
          <form onSubmit={generate}>
            <TextArea
              rows={3}
              maxLength={4000}
              label="Describe a screen"
              value={prompt}
              disabled={!ready || busy}
              onChange={(e) => {
                setPrompt(e.target.value);
                setError("");
              }}
            />
            {verify &&
              (siteKey ? (
                <TurnstileChallenge key={attempt} siteKey={siteKey} onToken={setToken} />
              ) : (
                <p>Custom generation is unavailable. You can use the examples.</p>
              ))}
            <div className={css.submit}>
              <Button disabled={!ready || busy || !prompt.trim() || (verify && !token)} type="submit">
                {busy ? "Generating…" : "Generate with AI"}
              </Button>
              <small>
                OpenAI processes your description. Leave out private details. Planner’s daily limit applies.
              </small>
            </div>
            {error && (
              <p className={css.error} role="alert">
                {error}
              </p>
            )}
          </form>
          <a className={css.jump} href="#screen-preview">
            Back to preview <ArrowUp size={16} aria-hidden />
          </a>
        </div>
      </div>
    </section>
  );
}
