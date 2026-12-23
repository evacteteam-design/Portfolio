import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, ChevronDown, CircleAlert, Compass, Globe, LayoutDashboard, Mic, Smartphone, Square, Paperclip, X, FileText } from "lucide-react";
import { Button, SelectField } from "@akhil-vanga/design-system";
import { TurnstileChallenge } from "@/components/TurnstileChallenge";
import { useSpeechDictation } from "@/hooks/useSpeechDictation";
import type { BriefIssue } from "@/lib/brief-presentation";
import { UX_TEXT_LIMITS, CONTEXT_FIELDS, MAX_PLAN_BYTES, UX_PLATFORMS, type PlanContext, type PlatformPreference } from "@/types/ux-architect";
import { isBulkPaste, planAccept, readPlanMaterial } from "@/lib/plan-materials";
import { BriefPreview } from "./BriefPreview";
import { assessIntake, directions, isDirection, offlineReply, privacyIssue, type Direction, type FollowUp, type PlannerReply } from "@/lib/planner-intake";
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

const listeningHint = "Listening… Choose Done to review. Your browser may process speech online.";

function TalkButton({ voice, field, disabled, onStart }: {
  voice: ReturnType<typeof useSpeechDictation>;
  field: "ux-idea" | "planner-answer";
  disabled: boolean;
  onStart: () => void;
}) {
  if (!voice.supported) return null;
  const action = voice.listening ? "Done" : "Talk";
  return (
    <button
      type="button"
      className={styles.mic}
      title="Your browser may process speech online."
      aria-controls={field}
      aria-label={action + (field === "ux-idea" ? " — original question" : " — follow-up answer")}
      aria-pressed={voice.listening}
      disabled={disabled}
      onClick={voice.listening ? voice.stop : onStart}
    >
      {voice.listening ? <Square size={15} fill="currentColor" aria-hidden="true" /> : <Mic size={18} aria-hidden="true" />}
      {action}
    </button>
  );
}

export interface BriefRequest {
  idea: string;
  platform: PlatformPreference;
  direction: Direction;
  followUp?: FollowUp;
  context: PlanContext;
  materials?: string[];
  turnstileToken?: string;
}

export function BriefComposer({ onGenerate, onManual, initialProblem, active, visitorLimit, error, clearError, openSample, onReturn }: {
  initialProblem: string;
  onManual: (plan: ReturnType<typeof workingPlan>) => void;
  onGenerate: (request: BriefRequest) => Promise<PlannerReply | null | undefined>;
  active: boolean;
  visitorLimit: number;
  error: BriefIssue | null;
  clearError: () => void;
  openSample: React.MouseEventHandler<HTMLButtonElement>;
  onReturn?: () => void;
}) {
  const [idea, setIdea] = useState(initialProblem);
  const [platform, setPlatform] = useState<PlatformPreference>("Recommend");

  const [direction, setDirection] = useState<Direction>("auto");
  const [reply, setReply] = useState<PlannerReply | null>(null);
  const [clarification, setClarification] = useState("");
  const [followError, setFollowError] = useState("");
  const details = useRef<HTMLDetailsElement>(null);
  const response = useRef<HTMLElement>(null);
  const asking = reply?.kind === "question";
  const showPlatform = ["auto", "new", "improve", "prototype", "combined"].includes(direction);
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
  const questions = planQuestions(combined, direction);
  const [token, setToken] = useState("");
  const [feedback, setFeedback] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const answerInput = useRef<HTMLTextAreaElement>(null);
  const voice = useSpeechDictation({ onText: setIdea });
  const answerVoice = useSpeechDictation({ onText: setClarification });
  const listening = voice.listening || answerVoice.listening;
  const empty = !combined;
  const paused = verificationRequired && !previewOnly && visitorLimit === 0;
  const [ownPlan, setOwnPlan] = useState(false);
  const [planName, setPlanName] = useState("");
  const [change, setChange] = useState("");
  const manual = ownPlan || previewOnly || paused;
  const waiting = verificationRequired && !previewOnly && (!token || paused);
  const { cancel } = voice;
  const { cancel: cancelAnswer } = answerVoice;

  useEffect(() => {
    if (!active) {
      cancel();
      cancelAnswer();
    }
  }, [active, cancel, cancelAnswer]);

  useEffect(() => {
    const field = answerVoice.listening ? answerInput.current : input.current;
    if (listening && field) field.scrollTop = field.scrollHeight;
  }, [listening, answerVoice.listening, idea, clarification]);

  useEffect(() => {
    if (!reply || !active || error) return;
    response.current?.focus({ preventScroll: true });
    response.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [reply, active, error]);

  function resetReply() {
    cancelAnswer();
    setReply(null);
    setClarification("");
    setFollowError("");
    clearError();
    setFeedback("");
  }

  function preserveFollowUp() {
    if (asking && clarification.trim()) setIdea([idea, clarification.trim()].filter(Boolean).join("\n\n"));
    resetReply();
  }

  function reconsider() {
    preserveFollowUp();
    if (details.current) {
      details.current.open = true;
      const approach = details.current.querySelector<HTMLElement>("#planner-direction");
      approach?.focus({ preventScroll: true });
      approach?.scrollIntoView({ block: "center" });
    }
  }

  function attach(name: string, text: string) {
    const source = { id: ++serial.current, name, text };
    setSources(previous => [...previous, source]);
    resetReply();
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

  function edit(text: string) {
    resetReply();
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

  async function run(local: boolean, answer = clarification.trim()) {
    if (!active || reading || listening || (waiting && !local)) return;
    if (empty) {
      setFeedback("Tell us what’s happening, paste notes or attach a document.");
      input.current?.focus();
      return;
    }
    if (asking && !answer) {
      setFollowError("Add a detail or choose “I’m not sure.”");
      answerInput.current?.focus();
      return;
    }
    const follow = asking ? { question: reply.next, answer } : undefined;
    const request: BriefRequest = {
      idea: idea.trim(), platform: showPlatform ? platform : "Recommend", direction, context: collectAnswers(),
      ...(follow && { followUp: follow }),
      ...(materials.length > 0 && { materials }),
      ...(!local && verificationRequired && { turnstileToken: token }),
    };
    clearError();
    setFeedback("");
    setFollowError("");
    const assessment = assessIntake(request);
    if (assessment.reply?.kind === "private") {
      const source = sources.find(item => privacyIssue({ idea: "", materials: [item.text] }));
      if (source) setPreview(source.id);
      if (privacyIssue({ idea: "", context: request.context }) && details.current) details.current.open = true;
    }
    if (assessment.reply?.kind === "private" && asking) {
      setFollowError(assessment.reply.answer + " " + assessment.reply.next);
      answerInput.current?.focus();
      return;
    }
    if (!local && new Blob([JSON.stringify(request)]).size > MAX_PLAN_BYTES) {
      const message = "This is more than one AI request can hold. Your notes are intact. Split the material or remove an attachment before sending.";
      if (asking) setFollowError(message);
      else setFeedback(message);
      return;
    }
    // Keep the clarification visible and editable on return from any result.
    // Only the request currently in flight needs the separate question/answer pair.
    function finish(value: PlannerReply | null) {
      cancelAnswer();
      if (follow && follow.answer !== "I’m not sure") {
        setIdea([idea, follow.answer].filter(Boolean).join("\n\n"));
      }
      setClarification("");
      setReply(value);
    }
    if (assessment.reply) {
      finish(assessment.reply);
      return;
    }
    if (local) {
      const suggestion = offlineReply(request, assessment.direction);
      if (suggestion) {
        finish(suggestion);
        return;
      }
      const product = ["new", "improve", "prototype", "combined"].includes(assessment.direction);
      const problem = [combined, follow?.answer].filter(Boolean).join("\n\n");
      const preference = assessment.direction === "process" ? "Recommend"
        : product && platform === "Recommend" ? (/\bmobile\b/i.test(problem) ? "Mobile app" : "Web SaaS") : platform;
      setOwnPlan(true);
      finish(null);
      onManual(workingPlan(problem, request.context, preference, planName.trim(), change.trim(), assessment.direction));
      return;
    }
    const result = await onGenerate(request);
    if (result !== undefined) finish(result);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(manual);
  }

  return <>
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
                  resetReply();
                }}><X size={17} /></button>
              </div>
              {preview === source.id && <textarea id={"planner-source-" + source.id} rows={6} aria-label={"Text from " + source.name}
                value={source.text} data-lenis-prevent="" onChange={event => {
                  const text = event.currentTarget.value;
                  resetReply();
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
          readOnly={listening}
          aria-describedby="draft-feedback"
          aria-invalid={Boolean(feedback)}
          data-lenis-prevent=""
        />
        <div className={styles.tools}>
          <TalkButton voice={voice} field="ux-idea" disabled={answerVoice.listening} onStart={() => {
            resetReply();
            voice.start(idea);
          }} />
          <button type="button" disabled={reading || answerVoice.listening} className={styles.attach} onClick={() => picker.current?.click()}
            title="Attach text from a PDF, DOCX, PPTX, XLSX, TXT, CSV, Markdown or transcript file">
            <Paperclip size={17} aria-hidden="true" /> {reading ? "Reading…" : "Attach"}
          </button>
        </div>
      </div>
      <p id="draft-feedback" role="status" className={styles.feedback} data-error={Boolean(voice.error || feedback)}>
        {feedback || voice.error || (voice.listening
          ? listeningHint
          : reading ? "Reading files in your browser…" : null)}
      </p>
      {fileErrors.length > 0 && <div role="alert" className={styles.fileErrors}>
        {fileErrors.map((message, i) => <p key={i}>{message}</p>)}
        <button type="button" onClick={() => setFileErrors([])}>Dismiss</button>
      </div>}
      <div className={styles.examples} role="group" aria-label="Example problems">
        <span>Examples</span>
        {problemExamples.map(preset => (
          <button type="button" key={preset.label} disabled={listening}
            onClick={() => {
              setDirection("auto");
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
      <details ref={details} className={styles.more}>
        <summary>Add more detail (optional) <ChevronDown size={17} aria-hidden="true" /></summary>
        <div className={styles.questions}>
          <SelectField id="planner-direction" label="What would help most?" value={direction}
            onChange={event => {
              const value = event.target.value;
              if (isDirection(value)) { preserveFollowUp(); setDirection(value); }
            }}>
            {Object.entries(directions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </SelectField>
          {CONTEXT_FIELDS.map(field => (
            <div key={field}>
              <label htmlFor={field}>{questions[field]}</label>
              <textarea rows={2} id={field} placeholder="I’m not sure yet"
                value={answers[field] ?? ""}
                onChange={event => {
                  resetReply();
                  setAnswers({ ...answers, [field]: event.currentTarget.value });
                }} />
            </div>
          ))}
        </div>
        {manual && (showPlatform || direction === "process") && <>
          <div className={styles.questions}>
            <div>
              <label htmlFor="manual-name">Plan name</label>
              <input id="manual-name" value={planName} maxLength={UX_TEXT_LIMITS.brief.projectTitle}
                placeholder="Leave blank for a suggested name" onChange={event => { resetReply(); setPlanName(event.currentTarget.value); }} />
            </div>
            <div>
              <label htmlFor="manual-change">What would you try first?</label>
              <textarea id="manual-change" value={change} rows={2} maxLength={UX_TEXT_LIMITS.adviceStep.detail}
                placeholder="Describe a change you can test with a small group." onChange={event => { resetReply(); setChange(event.currentTarget.value); }} />
            </div>
          </div>
        </>}
        {showPlatform && <fieldset className={styles.platform}>
          <legend>Preferred platform if screens would help</legend>
          <div>
            {(["Recommend", ...UX_PLATFORMS] as const).map(option => {
              const { label, Icon } = platforms[option];
              return (
                <label key={option}>
                  <input type="radio" className="sr-only" name="platform" value={option}
                    checked={platform === option}
                    onChange={() => { resetReply(); setPlatform(option); }} />
                  <Icon size={18} aria-hidden="true" />
                  {option === "Recommend" ? "No preference" : label}
                </label>
              );
            })}
          </div>
        </fieldset>}
      </details>
      {direction !== "auto" && <div className={styles.direction}>
        <span>{directions[direction]}</span>
        <button type="button" onClick={reconsider}>Change approach</button>
      </div>}
      {error && (
        <div className={styles.problem} role="alert" tabIndex={-1}>
          <CircleAlert size={20} aria-hidden="true" />
          <div>
            <strong>{error.title}</strong>
            <p>{error.detail}</p>
            <button type="button" disabled={reading || listening} onClick={() => { setOwnPlan(true); void run(true); }}>Show a built-in suggestion</button>
            <button type="button" onClick={openSample}>See an example <ArrowRight size={16} aria-hidden="true" /></button>
          </div>
        </div>
      )}
      {active && verificationRequired && !manual &&
        <TurnstileChallenge siteKey={siteKey} onToken={setToken} />}
      {!reply && <Button type="submit" size="lg" disabled={(!manual && waiting) || voice.listening || reading}>
        {manual && change.trim() ? "Start my plan" : "Show me what to try first"} <ArrowRight size={18} aria-hidden="true" />
      </Button>}
      <p className={styles.policy}>
        {manual ? <>The built-in guide works in your browser. Dictation may use an online speech service.{!previewOnly && !paused && (
          <> <button type="button" onClick={() => { resetReply(); setOwnPlan(false); }}>Use AI instead</button></>
        )}</> : (
          <>Your message and attached text go to OpenAI when you submit. Remove private information first.{verificationRequired && (
            <> Cloudflare checks requests. Limit of {visitorLimit} per network every 24 hours.</>
          )} <button type="button" onClick={() => { resetReply(); setOwnPlan(true); }}>Work without AI</button></>
        )}
      </p>
    </form>
    {reply ? (
      <section className={styles.reply} tabIndex={-1} ref={response} aria-labelledby="planner-reply">
        <h2 id="planner-reply">{reply.title}</h2>
        <p>{reply.answer}</p>
        {reply.points.length > 0 && <ul>
          {reply.points.map((point, i) => <li key={i}>
            <strong>{point.title}</strong>
            <p>{point.detail}</p>
          </li>)}
        </ul>}
        {asking ? <>
          <div className="av-field">
            <label className="av-label" htmlFor="planner-answer">{reply.next}</label>
            <div className={styles.editor}>
              <textarea ref={answerInput} id="planner-answer" rows={3} value={clarification}
                placeholder={answerVoice.listening ? "Listening…" : "Your answer"}
                readOnly={answerVoice.listening} data-lenis-prevent=""
                aria-describedby="answer-feedback" aria-invalid={Boolean(followError)}
                onChange={event => {
                  if (answerVoice.error) cancelAnswer();
                  clearError();
                  setFollowError("");
                  setClarification(event.target.value);
                }}
                onKeyDown={event => {
                  if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    void run(manual);
                  }
                }} />
              {answerVoice.supported && <div className={styles.tools}>
                <TalkButton voice={answerVoice} field="planner-answer" disabled={reading || voice.listening}
                  onStart={() => {
                    clearError();
                    setFollowError("");
                    answerVoice.start(clarification);
                  }} />
              </div>}
            </div>
            <p id="answer-feedback" role="status" className={styles.feedback} data-error={Boolean(followError || answerVoice.error)}>
              {followError || answerVoice.error || (answerVoice.listening ? listeningHint
                : !answerVoice.supported ? "Type your answer or use your keyboard’s microphone." : null)}
            </p>
          </div>
          <div className={styles.replyActions}>
            <Button type="button" disabled={listening || reading || (waiting && !manual)} onClick={() => void run(manual)}>Continue <ArrowRight size={17} aria-hidden="true" /></Button>
            <button type="button" className={styles.sampleLink} disabled={listening || reading} onClick={() => void run(true, "I’m not sure")}>I’m not sure</button>
          </div>
        </> : <p className={styles.next}>{reply.next}</p>}
        <div className={styles.replyActions}>
          <button type="button" className={styles.sampleLink} onClick={() => {
            const source = reply.kind === "private" && sources.find(item => privacyIssue({ idea: "", materials: [item.text] }));
            const field = reply.kind === "private" && CONTEXT_FIELDS.find(key => privacyIssue({ idea: answers[key] ?? "" }));
            preserveFollowUp();
            const target = source ? document.getElementById("planner-source-" + source.id) : field ? document.getElementById(field) : null;
            (target ?? input.current)?.focus();
          }}>{reply.kind === "private" ? "Review my input" : "Edit my question"}</button>
          {direction === "auto" && reply.kind !== "private" && reply.kind !== "outside" &&
            <button type="button" className={styles.sampleLink} onClick={reconsider}>Change approach</button>}
        </div>
      </section>
    ) : <BriefPreview onOpen={openSample} />}
  </>;
}
