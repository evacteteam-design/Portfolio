import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, CircleAlert, Copy, Globe, LayoutDashboard, Mic, Smartphone, Square } from "lucide-react";
import { Button } from "@akhil-vanga/design-system";
import { TurnstileChallenge } from "@/components/TurnstileChallenge";
import { useSpeechDictation } from "@/hooks/useSpeechDictation";
import type { BriefIssue } from "@/lib/brief-presentation";
import { UX_PLATFORMS, type UXPlatform } from "@/types/ux-architect";
import styles from "./ux-brief.module.css";

const presets = [
  { label: "Beat procrastination", idea: "I keep putting off big projects until the last minute. How can I stay focused and actually finish them?" },
  { label: "Find a dog walker", idea: "A neighborhood app that helps busy dog owners find trusted, last-minute walkers nearby." },
];
const platforms = {
  "Mobile app": { label: "Mobile app", Icon: Smartphone },
  "Web SaaS": { label: "Web app", Icon: Globe },
  "Enterprise dashboard": { label: "Dashboard", Icon: LayoutDashboard },
};
const minLength = 10;
const maxLength = 500;
const verificationRequired = process.env.NODE_ENV === "production";
const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";
const previewOnly = verificationRequired && !siteKey;

export interface BriefRequest {
  idea: string;
  platform: UXPlatform;
  turnstileToken?: string;
}

export function BriefComposer({ onGenerate, active, visitorLimit, error, clearError, openSample, onReturn }: {
  onGenerate: (request: BriefRequest) => void;
  active: boolean;
  visitorLimit: number;
  error: BriefIssue | null;
  clearError: () => void;
  openSample: () => void;
  onReturn?: () => void;
}) {
  const [idea, setIdea] = useState("");
  const [platform, setPlatform] = useState<UXPlatform>("Mobile app");
  const [token, setToken] = useState("");
  const [feedback, setFeedback] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const voice = useSpeechDictation({ maxLength, onText: setIdea });
  const tooShort = idea.trim().length < minLength;
  const paused = verificationRequired && !previewOnly && visitorLimit === 0;
  const waiting = verificationRequired && !previewOnly && (!token || paused);
  const { cancel } = voice;

  useEffect(() => {
    if (!active) cancel();
  }, [active, cancel]);

  function edit(text: string) {
    clearError();
    setFeedback("");
    setIdea(text);
    voice.cancel();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!active || waiting || voice.listening) return;
    if (tooShort) {
      setFeedback(idea.trim() ? "Add a little more detail. Use at least 10 characters." : "Enter an idea or choose an example below.");
      input.current?.focus();
      return;
    }
    // A build without a public verification key must never submit a production request.
    if (previewOnly) {
      try {
        await navigator.clipboard.writeText(`${platform}\n\n${idea.trim()}`);
        setFeedback("Draft copied.");
      } catch {
        input.current?.select();
        setFeedback("Select and copy your idea to save it.");
      }
      return;
    }
    setFeedback("");
    onGenerate({ idea: idea.trim(), platform, ...(verificationRequired && { turnstileToken: token }) });
  }

  return (
    <form className={styles.form} onSubmit={submit} aria-labelledby="idea-title" noValidate>
      <div className={styles.introRow}>
        <h2 id="idea-title"><label htmlFor="ux-idea">What’s your <em>idea?</em></label></h2>
        {onReturn && <button type="button" onClick={onReturn}>View last brief <ArrowRight aria-hidden="true" size={16} /></button>}
      </div>
      <p className={styles.intro}>Describe a problem or a product. Leave out private details.</p>
      <div className={styles.editor}>
        <textarea
          ref={input}
          id="ux-idea"
          rows={4}
          placeholder={voice.listening ? "Listening…" : "How could an app help busy dog owners find a walker at short notice?"}
          value={idea}
          onChange={event => edit(event.currentTarget.value)}
          onKeyDown={event => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          readOnly={voice.listening}
          minLength={minLength}
          maxLength={maxLength}
          required
          aria-describedby="idea-count draft-feedback"
          aria-invalid={tooShort && Boolean(feedback)}
          data-lenis-prevent=""
        />
        <div className={styles.tools}>
          {voice.supported && (
            <button
              className={styles.mic}
              title="Your browser may process speech online."
              aria-pressed={voice.listening}
              type="button"
              disabled={!voice.listening && idea.length === maxLength}
              onClick={() => {
                clearError();
                setFeedback("");
                if (voice.listening) voice.stop();
                else voice.start(idea);
              }}
            >
              {voice.listening ? <Square size={15} fill="currentColor" aria-hidden="true" /> : <Mic size={18} aria-hidden="true" />}
              {voice.listening ? "Stop listening" : "Dictate"}
            </button>
          )}
          <span id="idea-count">{idea.length} / {maxLength}<span className="sr-only"> characters</span></span>
        </div>
      </div>
      <p id="draft-feedback" role="status" className={styles.feedback} data-error={Boolean(voice.error) || (tooShort && Boolean(feedback))}>
        {feedback || voice.error || (voice.listening
          ? "Listening… Your browser may process speech online. Pause to finish."
          : voice.limitReached ? "You reached the character limit. Review your draft before continuing." : null)}
      </p>
      <div className={styles.examples}>
        <span>Try</span>
        {presets.map(preset => (
          <button type="button" key={preset.label}
            onClick={() => {
              edit(preset.idea);
              input.current?.focus({ preventScroll: true });
            }}>
            {preset.label}
          </button>
        ))}
      </div>
      <fieldset className={styles.platform}>
        <legend>Target platform</legend>
        <div>
          {UX_PLATFORMS.map(option => {
            const { label, Icon } = platforms[option];
            return (
              <label key={option}>
                <input type="radio" className="sr-only" name="platform" value={option}
                  checked={platform === option}
                  onChange={() => { clearError(); setPlatform(option); setFeedback(""); }} />
                <Icon size={18} aria-hidden="true" />
                {label}
              </label>
            );
          })}
        </div>
      </fieldset>
      {error && (
        <div className={styles.problem} role="alert" tabIndex={-1}>
          <CircleAlert size={20} aria-hidden="true" />
          <div>
            <strong>{error.title}</strong>
            <p>{error.detail}</p>
            <button type="button" onClick={openSample}>Explore a sample brief <ArrowRight size={16} aria-hidden="true" /></button>
          </div>
        </div>
      )}
      {active && verificationRequired && !previewOnly && !paused && (
        <TurnstileChallenge siteKey={siteKey} onToken={setToken} />
      )}
      {previewOnly && (
        <p className={styles.availability}>Preview mode. Copy your draft or open the sample brief.</p>
      )}
      <Button type="submit" size="lg" variant={previewOnly ? "secondary" : "primary"}
        disabled={waiting || voice.listening}>
        {previewOnly ? <><Copy size={17} aria-hidden="true" /> Copy draft</>
          : <>Create UX brief <ArrowRight size={18} aria-hidden="true" /></>}
      </Button>
      <p className={styles.policy}>
        {previewOnly ? "Your draft stays on this device." : paused ? "Live generation is paused." : (
          <>Your text goes to OpenAI.{verificationRequired && (
            <> Up to {visitorLimit} {visitorLimit === 1 ? "request" : "requests"} per network every 24 hours.</>
          )}</>
        )}
      </p>
    </form>
  );
}
