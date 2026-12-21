"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  describeDictationError,
  mergeDictation,
  pickDictationLanguage,
} from "@/lib/speech-dictation";

// The Web Speech API's recognizer isn't in TypeScript's DOM lib yet, so describe the parts we use.
interface RecognitionResultEvent extends Event {
  readonly results: SpeechRecognitionResultList;
}

interface RecognitionErrorEvent extends Event {
  readonly error: string;
}

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecognitionConstructor = new () => Recognition;

function getRecognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === "undefined" || !window.isSecureContext) return null;
  const speechWindow = window as Window & {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition ?? null;
}

const subscribeToNothing = () => () => {};

// Some browsers (embedded and in-app ones especially) expose the API but never start listening.
const START_TIMEOUT_MS = 6_000;
// First-time visitors need time to answer the browser's microphone prompt.
const PERMISSION_PROMPT_TIMEOUT_MS = 30_000;
// A stop normally ends within a second; past this, assume the browser won't confirm it.
const STOP_TIMEOUT_MS = 3_000;

interface SpeechDictationOptions {
  onText: (text: string) => void;
}

export function useSpeechDictation({ onText }: SpeechDictationOptions) {
  // False during SSR and hydration, so the server markup never includes a control that might not work.
  const supported = useSyncExternalStore(
    subscribeToNothing,
    () => getRecognitionConstructor() !== null,
    () => false,
  );
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const recognitionRef = useRef<Recognition | null>(null);
  const endRef = useRef<(() => void) | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const onTextRef = useRef(onText);

  useEffect(() => {
    onTextRef.current = onText;
  }, [onText]);

  const clearTimers = useCallback(() => {
    clearTimeout(timerRef.current);
    timerRef.current = undefined;
  }, []);

  /** Stops immediately and ignores anything still in flight. */
  const cancel = useCallback(() => {
    clearTimers();
    setError("");
    const recognition = recognitionRef.current;
    if (!recognition) return;
    recognitionRef.current = null;
    endRef.current = null;
    recognition.abort();
    setListening(false);
  }, [clearTimers]);

  useEffect(() => cancel, [cancel]);

  /** Finishes the current phrase and keeps what was heard for editing, without submitting it. */
  const stop = useCallback(() => {
    endRef.current?.();
  }, []);

  /** `base` is the text already in the field; speech is appended to it. */
  const start = useCallback(
    (base: string) => {
      const RecognitionImpl = getRecognitionConstructor();
      if (!RecognitionImpl || recognitionRef.current) return;

      const recognition = new RecognitionImpl();
      recognition.lang = pickDictationLanguage(navigator.language);
      // Chrome on Android repeats earlier phrases in continuous mode, so there it takes one
      // utterance per tap; each new tap appends to what's already in the field.
      recognition.continuous = !/Android/i.test(navigator.userAgent);
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      // Events can still arrive after cancel(); only the active recognizer may touch state.
      const isActive = () => recognitionRef.current === recognition;
      let started = false;
      let stopping = false;

      const finish = () => {
        if (!isActive()) return;
        clearTimers();
        recognitionRef.current = null;
        endRef.current = null;
        setListening(false);
      };

      // Keep any final words the browser delivers after stop, then let the user review.
      const end = () => {
        if (!isActive() || stopping) return;
        stopping = true;
        clearTimers();
        recognition.stop();
        if (!isActive()) return;
        timerRef.current = setTimeout(() => {
          finish();
          recognition.abort();
        }, STOP_TIMEOUT_MS);
      };

      const giveUp = () => {
        if (!isActive() || started) return;
        cancel();
        setError(describeDictationError("unavailable") ?? "");
      };

      recognition.onstart = () => {
        started = true;
      };
      recognition.onresult = (event) => {
        if (!isActive()) return;
        started = true;
        const spoken = Array.from(event.results, (result) => result[0]?.transcript ?? "").join(" ");
        onTextRef.current(mergeDictation(base, spoken).text);
      };
      recognition.onerror = (event) => {
        if (!isActive()) return;
        const message = describeDictationError(event.error);
        if (message) setError(message);
      };
      recognition.onend = finish;

      clearTimers();
      setError("");
      recognitionRef.current = recognition;
      endRef.current = end;
      try {
        recognition.start();
        setListening(true);
      } catch {
        recognitionRef.current = null;
        endRef.current = null;
        setError(describeDictationError("start-failed") ?? "");
        return;
      }

      const watchdog = setTimeout(giveUp, START_TIMEOUT_MS);
      timerRef.current = watchdog;
      navigator.permissions
        ?.query({ name: "microphone" as PermissionName })
        .then((status) => {
          if (status.state !== "prompt" || !isActive() || timerRef.current !== watchdog) return;
          clearTimeout(watchdog);
          timerRef.current = setTimeout(giveUp, PERMISSION_PROMPT_TIMEOUT_MS);
        })
        .catch(() => {});
    },
    [cancel, clearTimers],
  );

  return { supported, listening, error, start, stop, cancel };
}
