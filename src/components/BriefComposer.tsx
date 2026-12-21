import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, ChevronDown, CircleAlert, Compass, Globe, LayoutDashboard, Mic, Smartphone, Square, Paperclip, X, FileText } from "lucide-react";
import { Button } from "@akhil-vanga/design-system";
import { TurnstileChallenge } from "@/components/TurnstileChallenge";
import { useSpeechDictation } from "@/hooks/useSpeechDictation";
import type { BriefIssue } from "@/lib/brief-presentation";
import { UX_TEXT_LIMITS, CONTEXT_FIELDS, MAX_PLAN_BYTES, UX_PLATFORMS, type PlanContext, type PlatformPreference } from "@/types/ux-architect";
import { isBulkPaste, planAccept, readPlanMaterial } from "@/lib/plan-materials";
import { workingPlan } from "@/lib/working-plan";
import { planQuestions, problemExamples } from "@/lib/plan-questions";
import styles from "./ux-brief.module.css";

const platforms = {
  Recommend: { label: "Suggest one", Icon: Compass },
  "Mobile app": { label: "Mobile app", Icon: Smartphone },
  "Web SaaS": { label: "Web app", Icon: Globe },
  "Enterprise dashboard": { label: "Dashboard", Icon: LayoutDashboard },
};
type Source = { id: number; name: string; text: string };
const verificationRequired = process.env.NODE_ENV === "production";
const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";
const previewOnly = verificationRequired && !siteKey;

export interface BriefRequest {
  idea: string;
  platform: PlatformPreference;
  context: PlanContext;
  materials?: string[];
  turnstileToken?: string;
}

export function BriefComposer({ onGenerate, onManual, initialProblem, active, visitorLimit, error, clearError, openSample, onReturn }: {
  initialProblem: string;
  onManual: (plan: ReturnType<typeof workingPlan>) => void;
  onGenerate: (request: BriefRequest) => void;
  active: boolean;
  visitorLimit: number;
  error: BriefIssue | null;
  clearError: () => void;
  openSample: React.MouseEventHandler<HTMLButtonElement>;
  onReturn?: () => void;
}) {
  const [idea, setIdea] = useState(initialProblem);
  const [platform, setPlatform] = useState<PlatformPreference>("Recommend");

  const [answers, setAnswers] = useState<PlanContext>({});
  const picker = useRef<HTMLInputElement>(null);
  const serial = useRef(0);
  const [sources, setSources] = useState<Source[]>([]);
  const [reading, setReading] = useState(false);
  const [fileErrors, setFileErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState<number | null>(null);
  const materials = sources.map(source => source.text).filter(text => text.trim());
  const combined = [idea.trim(), ...materials].filter(Boolean).join("\n\n").trim();
  const questions = planQuestions(combined);
  const [token, setToken] = useState("");
  const [feedback, setFeedback] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const voice = useSpeechDictation({ onText: setIdea });
  const empty = !combined;
  const paused = verificationRequired && !previewOnly && visitorLimit === 0;
  const [ownPlan, setOwnPlan] = useState(false);
  const [planName, setPlanName] = useState("");
  const [change, setChange] = useState("");
  const manual = ownPlan || previewOnly || paused;
  const waiting = verificationRequired && !previewOnly && (!token || paused);
  const { cancel } = voice;

  useEffect(() => {
    if (!active) cancel();
  }, [active, cancel]);

  useEffect(() => {
    if (voice.listening && input.current) input.current.scrollTop = input.current.scrollHeight;
  }, [voice.listening, idea]);

  function attach(name: string, text: string) {
    const source = { id: ++serial.current, name, text };
    setSources(previous => [...previous, source]);
    clearError();
    setFeedback("");
  }

  async function addFiles(files: File[]) {
    if (!files.length || reading) return;
    setReading(true);
    setFileErrors([]);
    const errors: string[] = [];
    for (const file of files) {
      try {
        attach(file.name, await readPlanMaterial(file));
      } catch (cause) {
        errors.push(file.name + " — " + (cause instanceof Error ? cause.message : "Couldn’t read this document."));
      }
    }
    setFileErrors(errors);
    setReading(false);
  }

  function localDraft() {
    setOwnPlan(true);
    onManual(workingPlan(combined, collectAnswers(), platform, planName.trim(), change.trim()));
  }

  function edit(text: string) {
    clearError();
    setFeedback("");
    setIdea(text);
    voice.cancel();
  }

  function collectAnswers() {
    const context: PlanContext = {};
    for (const field of CONTEXT_FIELDS) {
      const answer = answers[field]?.trim();
      if (answer) context[field] = answer;
    }
    return context;
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!active || reading || voice.listening || (waiting && !manual)) return;
    if (empty) {
      setFeedback("Tell us what’s happening, paste notes or attach a document.");
      input.current?.focus();
      return;
    }
    if (manual) return localDraft();
    const request: BriefRequest = {
      idea: idea.trim(), platform, context: collectAnswers(),
      ...(materials.length > 0 && { materials }),
      ...(verificationRequired && { turnstileToken: token }),
    };
    if (new Blob([JSON.stringify(request)]).size > MAX_PLAN_BYTES) {
      setFeedback("This is more than one AI request can hold. Your notes are intact. Split the material or remove an attachment before sending.");
      return;
    }
    setFeedback("");
    onGenerate(request);
  }

  return (
    <form className={styles.form} onSubmit={submit} aria-labelledby="idea-title" noValidate>
      <div className={styles.introRow}>
        <h2 id="idea-title"><label htmlFor="ux-idea">What’s <em>going wrong?</em></label></h2>
        {onReturn && <button type="button" onClick={onReturn}>View last plan <ArrowRight aria-hidden="true" size={16} /></button>}
      </div>
      <p className={styles.intro}>{voice.supported ? "Talk it through, paste a conversation or attach your notes." : "Type, paste a conversation or attach notes. You can also use your keyboard’s microphone."}</p>
      <div className={styles.editor} data-dragging={dragging}
        onDragOver={event => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={event => {
          if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) setDragging(false);
        }}
        onDrop={event => {
          setDragging(false);
          if (!event.dataTransfer.files.length) return;
          event.preventDefault();
          void addFiles(Array.from(event.dataTransfer.files));
        }}>
        <input hidden type="file" multiple ref={picker} accept={planAccept} onChange={event => {
          void addFiles(Array.from(event.currentTarget.files ?? []));
          event.currentTarget.value = "";
        }} />
        {sources.length > 0 && <div className={styles.sources}>
          {sources.map(source => (
            <div key={source.id} className={styles.source}>
              <div>
                <button type="button" aria-expanded={preview === source.id}
                  onClick={() => setPreview(preview === source.id ? null : source.id)}>
                  <FileText size={17} aria-hidden="true" />
                  <span>{source.name}</span>
                  <ChevronDown size={16} aria-hidden="true" />
                </button>
                <button type="button" aria-label={"Remove " + source.name} onClick={() => {
                  setSources(previous => previous.filter(item => item.id !== source.id));
                  setFeedback("");
                  clearError();
                }}><X size={17} /></button>
              </div>
              {preview === source.id && <textarea rows={6} aria-label={"Text from " + source.name}
                value={source.text} data-lenis-prevent="" onChange={event => {
                  const text = event.currentTarget.value;
                  setFeedback("");
                  clearError();
                  setSources(previous => previous.map(item => item.id === source.id ? { ...item, text } : item));
                }} />}
            </div>
          ))}
          <p>Open a source to review or edit the text. Only the text is used.</p>
        </div>}
        <textarea
          ref={input}
          id="ux-idea"
          rows={4}
          placeholder={voice.listening ? "Listening…" : "Customers keep calling us because they don’t know when their refund will arrive."}
          value={idea}
          onPaste={event => {
            if (event.clipboardData.files.length) {
              event.preventDefault();
              void addFiles(Array.from(event.clipboardData.files));
              return;
            }
            const text = event.clipboardData.getData("text/plain");
            if (isBulkPaste(text) && text.trim() && event.currentTarget.selectionStart === event.currentTarget.selectionEnd) {
              event.preventDefault();
              attach("Pasted notes " + (serial.current + 1), text);
            }
          }}
          onChange={event => edit(event.currentTarget.value)}
          onKeyDown={event => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          readOnly={voice.listening}
          aria-describedby="draft-feedback"
          aria-invalid={Boolean(feedback)}
          data-lenis-prevent=""
        />
        <div className={styles.tools}>
          {voice.supported && (
            <button
              className={styles.mic}
              title="Your browser may process speech online."
              aria-pressed={voice.listening}
              type="button"
              onClick={() => {
                clearError();
                setFeedback("");
                if (voice.listening) voice.stop();
                else voice.start(idea);
              }}
            >
              {voice.listening ? <Square size={15} fill="currentColor" aria-hidden="true" /> : <Mic size={18} aria-hidden="true" />}
              {voice.listening ? "Done" : "Talk"}
            </button>
          )}
          <button type="button" disabled={reading} className={styles.attach} onClick={() => picker.current?.click()}
            title="Attach text from a PDF, DOCX, PPTX, XLSX, TXT, CSV, Markdown or transcript file">
            <Paperclip size={17} aria-hidden="true" /> {reading ? "Reading…" : "Attach"}
          </button>
        </div>
      </div>
      <p id="draft-feedback" role="status" className={styles.feedback} data-error={Boolean(voice.error || feedback)}>
        {feedback || voice.error || (voice.listening
          ? "Listening… Choose Done to review. Your browser may process speech online."
          : reading ? "Reading files in your browser…" : null)}
      </p>
      {fileErrors.length > 0 && <div role="alert" className={styles.fileErrors}>
        {fileErrors.map((message, i) => <p key={i}>{message}</p>)}
        <button type="button" onClick={() => setFileErrors([])}>Dismiss</button>
      </div>}
      <div className={styles.examples} role="group" aria-label="Example problems">
        <span>Examples</span>
        {problemExamples.map(preset => (
          <button type="button" key={preset.label} disabled={voice.listening}
            onClick={() => {
              setAnswers({});
              setPlanName("");
              setChange("");
              setPlatform("Recommend");
              edit(preset.idea);
              input.current?.focus({ preventScroll: true });
            }}>
            {preset.label}
          </button>
        ))}
      </div>
      <details className={styles.more}>
        <summary>Add more detail (optional) <ChevronDown size={17} aria-hidden="true" /></summary>
        <div className={styles.questions}>
          {CONTEXT_FIELDS.map(field => (
            <div key={field}>
              <label htmlFor={field}>{questions[field]}</label>
              <textarea rows={2} id={field} placeholder="I’m not sure yet"
                value={answers[field] ?? ""}
                onChange={event => {
                  clearError();
                  setFeedback("");
                  setAnswers({ ...answers, [field]: event.currentTarget.value });
                }} />
            </div>
          ))}
        </div>
        {manual && <>
          <div className={styles.questions}>
            <div>
              <label htmlFor="manual-name">Plan name</label>
              <input id="manual-name" value={planName} maxLength={UX_TEXT_LIMITS.brief.projectTitle}
                placeholder="Leave blank for a suggested name" onChange={event => setPlanName(event.currentTarget.value)} />
            </div>
            <div>
              <label htmlFor="manual-change">What would you try first?</label>
              <textarea id="manual-change" value={change} rows={2} maxLength={UX_TEXT_LIMITS.adviceStep.detail}
                placeholder="Describe a change you can test with a small group." onChange={event => setChange(event.currentTarget.value)} />
            </div>
          </div>
        </>}
        <fieldset className={styles.platform}>
          <legend>{manual ? "What are you planning?" : "Preferred platform"}</legend>
          <div>
            {(["Recommend", ...UX_PLATFORMS] as const).map(option => {
              const { label, Icon } = platforms[option];
              return (
                <label key={option}>
                  <input type="radio" className="sr-only" name="platform" value={option}
                    checked={platform === option}
                    onChange={() => { clearError(); setPlatform(option); setFeedback(""); }} />
                  <Icon size={18} aria-hidden="true" />
                  {manual && option === "Recommend" ? "Process" : label}
                </label>
              );
            })}
          </div>
        </fieldset>
      </details>
      {error && (
        <div className={styles.problem} role="alert" tabIndex={-1}>
          <CircleAlert size={20} aria-hidden="true" />
          <div>
            <strong>{error.title}</strong>
            <p>{error.detail}</p>
            <button type="button" disabled={reading || voice.listening} onClick={localDraft}>Show a built-in suggestion</button>
            <button type="button" onClick={openSample}>See an example <ArrowRight size={16} aria-hidden="true" /></button>
          </div>
        </div>
      )}
      {active && verificationRequired && !manual &&
        <TurnstileChallenge siteKey={siteKey} onToken={setToken} />}
      <Button type="submit" size="lg" disabled={(!manual && waiting) || voice.listening || reading}>
        {manual && change.trim() ? "Start my plan" : "Show me what to try first"} <ArrowRight size={18} aria-hidden="true" />
      </Button>
      <p className={styles.policy}>
        {manual ? <>The built-in guide works in your browser. Dictation may use an online speech service.{!previewOnly && !paused && (
          <> <button type="button" onClick={() => { clearError(); setOwnPlan(false); }}>Use AI instead</button></>
        )}</> : (
          <>Your message and attached text go to OpenAI when you submit. Remove private information first.{verificationRequired && (
            <> Cloudflare checks requests. Limit of {visitorLimit} per network every 24 hours.</>
          )} <button type="button" onClick={() => { clearError(); setOwnPlan(true); }}>Work without AI</button></>
        )}
      </p>
    </form>
  );
}
