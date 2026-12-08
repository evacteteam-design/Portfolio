"use client";

let voice: SpeechSynthesisVoice | null = null;

function pickVoice() {
  if (voice || typeof window === "undefined" || !window.speechSynthesis) return voice;
  const voices = window.speechSynthesis.getVoices();
  voice =
    voices.find((v) => /en/i.test(v.lang) && /female|samantha|zira|google uk english female|aria|jenny/i.test(v.name)) ??
    voices.find((v) => /^en/i.test(v.lang)) ??
    null;
  return voice;
}

export const speechAvailable = () => typeof window !== "undefined" && "speechSynthesis" in window;

export function stopSpeaking() {
  try {
    window.speechSynthesis?.cancel();
  } catch {
    // Nothing is speaking if the engine isn't available.
  }
}

/** Speaks `text` in a bright, light voice. Resolves when finished, stopped or unavailable. */
export function speak(text: string, onStart?: () => void): Promise<void> {
  return new Promise((resolve) => {
    if (!speechAvailable() || !text) {
      resolve();
      return;
    }
    stopSpeaking();
    try {
      const utterance = new SpeechSynthesisUtterance(text.slice(0, 1900));
      utterance.pitch = 1.6;
      utterance.rate = 1.05;
      const chosen = pickVoice();
      if (chosen) utterance.voice = chosen;
      utterance.onstart = () => onStart?.();
      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();
      window.speechSynthesis.speak(utterance);
    } catch {
      resolve();
    }
  });
}
