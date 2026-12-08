"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Mic, MicOff, Minus, Plus, SendHorizontal } from "lucide-react";
import { useSpeechDictation } from "@/hooks/useSpeechDictation";
import { hideCaption, setCaptionSpeaking, startCaption } from "@/lib/pip/caption";
import { localAnswer, routeForAnswer, TOPIC_BY_ID } from "@/lib/pip/knowledge";
import { speak, speechAvailable, stopSpeaking } from "@/lib/pip/speech";
import { discover, session } from "@/lib/pip/topicState";
import styles from "./pip.module.css";

interface Message {
  id: number;
  role: "pip" | "me";
  text: string;
  typing?: boolean;
}

const STARTERS = [
  "Tell me about Akhil's experience",
  "How does Akhil approach accessibility?",
  "What is UX Architect?",
  "Tell me about Axiom CI",
  "What does Akhil do for fun?",
];

const clean = (text: string) => String(text || "").replace(/[*_#`>]/g, "").replace(/\s+\n/g, "\n").trim();
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function Avatar() {
  return (
    <svg className={styles.avatar} viewBox="-1.3 -1.6 2.6 2.9" aria-hidden="true">
      <circle cx="0" cy="-1.18" r=".14" fill="#ff9fc9" stroke="#4b2f8a" strokeWidth=".06" />
      <path d="M0 -.9 L0 -1.05" stroke="#4b2f8a" strokeWidth=".07" strokeLinecap="round" />
      <ellipse cx="-1.05" cy="0" rx=".4" ry=".2" fill="#4b6fe0" stroke="#4b2f8a" strokeWidth=".06" />
      <ellipse cx="1.05" cy="0" rx=".4" ry=".2" fill="#4b6fe0" stroke="#4b2f8a" strokeWidth=".06" />
      <ellipse cx="0" cy="0" rx="1" ry=".92" fill="#ffb3d6" stroke="#4b2f8a" strokeWidth=".07" />
      <ellipse cx="0" cy=".02" rx=".58" ry=".5" fill="#fff8ff" stroke="#4b2f8a" strokeWidth=".06" />
      <circle cx="0" cy=".06" r=".32" fill="#3f6fe0" />
      <circle cx="0" cy=".08" r=".17" fill="#1d1646" />
      <circle cx="-.1" cy="-.06" r=".08" fill="#fff" />
      <path d="M-.14 .62Q0 .74 .14 .62" fill="none" stroke="#4b2f8a" strokeWidth=".05" strokeLinecap="round" />
    </svg>
  );
}

interface Props {
  visible: boolean;
  initialVoice: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function PipChat({ visible, initialVoice, onOpenChange }: Props) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([{ id: 0, role: "pip", text: "Hi, I'm Pip, short for Personal Intelligence Probe." }]);
  const [showChips, setShowChips] = useState(true);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<"ready" | "busy">("ready");
  const [voiceOn, setVoiceOn] = useState(initialVoice);
  const [liveOn, setLiveOn] = useState(false);
  const [notice, setNotice] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const tokenRef = useRef(0);
  const idRef = useRef(1);
  const thinkingRef = useRef(false);
  const speakingRef = useRef(false);
  const liveRef = useRef(false);
  const voiceRef = useRef(initialVoice);
  const askRef = useRef<(text: string) => Promise<void>>(async () => undefined);

  const { start: startDictation, cancel: cancelDictation, listening, error: dictationError, supported } = useSpeechDictation({
    maxLength: 400,
    onText: setInput,
    onDone: (text) => {
      voiceRef.current = true;
      setVoiceOn(true);
      void askRef.current(text);
    },
  });

  const setOpenState = useCallback(
    (next: boolean) => {
      setOpen(next);
      session.chatOpen = next;
      onOpenChange?.(next);
    },
    [onOpenChange],
  );

  useEffect(() => {
    const node = log.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, open]);

  useEffect(() => {
    // Surfacing the recognizer's error text is an external event, not derived state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (dictationError) setNotice(dictationError);
  }, [dictationError]);

  const listenAgain = useCallback(() => {
    if (!liveRef.current || thinkingRef.current || speakingRef.current) return;
    startDictation("");
  }, [startDictation]);

  const ask = useCallback(
    async (raw: string) => {
      const text = String(raw || "").trim().slice(0, 400);
      if (!text) return;
      const token = ++tokenRef.current;
      stopSpeaking();
      hideCaption();
      session.route.length = 0;
      setShowChips(false);
      setInput("");
      setNotice("");
      setOpenState(true);
      const typingId = idRef.current + 1;
      idRef.current += 2;
      setMessages((list) => [...list, { id: typingId - 1, role: "me", text }, { id: typingId, role: "pip", text: "Finding an answer…", typing: true }]);
      thinkingRef.current = true;
      setStatus("busy");
      await wait(900);
      if (token !== tokenRef.current) return;
      const out = localAnswer(text);
      const reply = clean(out.reply) || out.reply;
      thinkingRef.current = false;
      setMessages((list) => list.map((m) => (m.id === typingId ? { ...m, text: reply, typing: false } : m)));
      setStatus("ready");
      const speakIt = voiceRef.current && speechAvailable();
      startCaption(reply, routeForAnswer(out, reply, text), speakIt);
      if (out.primary_star && session.started) discover(out.primary_star);
      if (speakIt) {
        speakingRef.current = true;
        await speak(reply, () => setCaptionSpeaking(true));
        speakingRef.current = false;
        setCaptionSpeaking(false);
      }
      if (token === tokenRef.current) window.setTimeout(listenAgain, 500);
    },
    [listenAgain, setOpenState],
  );

  useEffect(() => {
    askRef.current = ask;
  }, [ask]);

  // Buildings, labels and the E key all route their questions through the chat.
  useEffect(() => {
    session.onAsk = (topicId) => {
      const topic = TOPIC_BY_ID[topicId];
      if (topic && session.started) void ask(topic.q);
    };
    return () => {
      session.onAsk = null;
    };
  }, [ask]);

  useEffect(() => () => stopSpeaking(), []);

  const toggleLive = useCallback(
    (force?: boolean) => {
      const next = force ?? !liveRef.current;
      liveRef.current = next;
      setLiveOn(next);
      if (next) {
        voiceRef.current = true;
        setVoiceOn(true);
        if (!thinkingRef.current && !speakingRef.current) startDictation("");
      } else {
        cancelDictation();
      }
    },
    [cancelDictation, startDictation],
  );

  const toggleVoice = () => {
    const next = !voiceOn;
    voiceRef.current = next;
    setVoiceOn(next);
    try {
      localStorage.setItem("pip-voice", next ? "on" : "off");
    } catch {
      // The preference just won't persist.
    }
    if (!next) {
      stopSpeaking();
      if (liveRef.current) toggleLive(false);
    }
  };

  const toggleMic = () => {
    if (liveRef.current) {
      toggleLive(false);
      return;
    }
    if (listening) cancelDictation();
    else {
      stopSpeaking();
      startDictation(input);
    }
  };

  const statusText = listening ? "Listening…" : status === "busy" ? "Finding an answer…" : liveOn ? "Live voice on" : "Ready";
  const statusClass = listening || liveOn ? styles.statLive : status === "busy" ? styles.statBusy : "";

  return (
    <aside
      className={`${styles.chat} ${visible ? styles.chatOn : ""} ${open ? "" : styles.chatMin}`}
      aria-label="Chat with Pip"
      onPointerDown={(event) => event.stopPropagation()}
    >
      <header
        onClick={(event) => {
          if (!open && !(event.target as HTMLElement).closest("button")) setOpenState(true);
        }}
      >
        <Avatar />
        <div>
          <b>Pip</b>
          <span className={`${styles.stat} ${statusClass}`}>{statusText}</span>
        </div>
        <button
          type="button"
          className={styles.minBtn}
          aria-expanded={open}
          aria-controls="pip-chat-body"
          aria-label={open ? "Minimize chat" : "Open chat"}
          onClick={() => setOpenState(!open)}
        >
          {open ? <Minus aria-hidden="true" /> : <Plus aria-hidden="true" />}
        </button>
      </header>
      <div id="pip-chat-body" className={styles.chatBody} hidden={!open}>
        <div ref={log} className={styles.log} role="log" aria-live="polite" aria-label="Conversation with Pip">
          {messages.map((message) => (
            <div key={message.id} className={`${styles.msg} ${message.role === "me" ? styles.msgMe : styles.msgPip} ${message.typing ? styles.msgTyping : ""}`}>
              {message.text}
            </div>
          ))}
        </div>
        {showChips && (
          <div className={styles.chips}>
            <p className={styles.chipsLabel}>Try asking</p>
            {STARTERS.map((question) => (
              <button key={question} type="button" onClick={() => void ask(question)}>
                {question}
              </button>
            ))}
          </div>
        )}
        <form
          className={styles.form}
          autoComplete="off"
          onSubmit={(event) => {
            event.preventDefault();
            cancelDictation();
            void ask(input);
          }}
        >
          <input
            value={input}
            maxLength={400}
            placeholder="Ask about Akhil's work, or say hi"
            aria-label="Message to Pip"
            onChange={(event) => setInput(event.target.value)}
          />
          {supported && (
            <button
              type="button"
              className={`${styles.iconBtn} ${listening ? styles.micOn : ""}`}
              aria-pressed={listening}
              aria-label="Microphone"
              title={listening ? "Turn microphone off" : "Turn microphone on"}
              onClick={toggleMic}
            >
              {listening ? <Mic aria-hidden="true" /> : <MicOff aria-hidden="true" />}
            </button>
          )}
          <button type="submit" className={`${styles.iconBtn} ${styles.sendBtn}`} aria-label="Send message">
            <SendHorizontal aria-hidden="true" />
          </button>
        </form>
        <div className={styles.foot}>
          <div className={styles.footRow}>
            {speechAvailable() && (
              <button type="button" className={styles.pill} aria-pressed={voiceOn} onClick={toggleVoice}>
                Voice replies: {voiceOn ? "On" : "Off"}
              </button>
            )}
            {supported && (
              <button type="button" className={styles.pill} aria-pressed={liveOn} onClick={() => toggleLive()}>
                Live voice: {liveOn ? "On" : "Off"}
              </button>
            )}
            <Link className={styles.pill} href="/#contact">
              Contact Akhil
            </Link>
          </div>
          <span>Pip answers from built-in notes about Akhil.</span>
          <span className={styles.chatNotice} role="status">
            {notice}
          </span>
        </div>
      </div>
    </aside>
  );
}
