"use client";

/**
 * Ambient music, synthesized with the Web Audio API (no audio files).
 * Each eight-second chord carries a four-note melody in D major.
 */

const MUSIC = [
  { chord: [146.83, 185, 220, 293.66], melody: [440, 369.99, 293.66, 369.99] },
  { chord: [123.47, 146.83, 185, 246.94], melody: [493.88, 369.99, 293.66, 246.94] },
  { chord: [98, 146.83, 196, 246.94], melody: [392, 493.88, 440, 369.99] },
  { chord: [110, 146.83, 220, 277.18], melody: [440, 329.63, 277.18, 293.66] },
];

export type MusicState = "off" | "on" | "resume";

let context: AudioContext | null = null;
let master: GainNode | null = null;
let effects: GainNode | null = null;
let reverb: ConvolverNode | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let step = 0;
let wanted = false;
let request = 0;
let state: MusicState = "off";
const listeners = new Set<() => void>();

function publish() {
  const playing = wanted && context?.state === "running";
  const next: MusicState = playing ? "on" : wanted ? "resume" : "off";
  if (next === state) return;
  state = next;
  listeners.forEach((listener) => listener());
}

export const getMusicState = () => state;
export function subscribeMusic(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function ensureContext() {
  if (context) return context;
  const AudioImpl = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioImpl();
  const gain = ctx.createGain();
  gain.gain.value = 0;
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -18;
  compressor.knee.value = 20;
  compressor.ratio.value = 3;
  gain.connect(compressor);
  const effectGain = ctx.createGain();
  effectGain.gain.value = 0.7;
  effectGain.connect(compressor);
  compressor.connect(ctx.destination);
  const convolver = ctx.createConvolver();
  const length = Math.floor(ctx.sampleRate * 2.5);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3);
  }
  convolver.buffer = impulse;
  const wet = ctx.createGain();
  wet.gain.value = 0.2;
  convolver.connect(wet);
  wet.connect(gain);
  ctx.onstatechange = publish;
  context = ctx;
  master = gain;
  effects = effectGain;
  reverb = convolver;
  return ctx;
}

function tone(frequency: number, volume: number, attack: number, duration: number) {
  if (!context || !master || !reverb) return;
  const now = context.currentTime;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.connect(gain);
  gain.connect(master);
  gain.connect(reverb);
  oscillator.start(now);
  oscillator.stop(now + duration + 0.05);
}

function note(frequency: number, volume: number) {
  tone(frequency, volume, 0.12, 3.4);
  tone(frequency * 2, volume * 0.1, 0.12, 2);
}

function play(first = false) {
  if (!wanted || !context) return;
  if ((first || context.state === "running") && !document.hidden) {
    const part = MUSIC[Math.floor(step / 4) % MUSIC.length];
    if (step % 4 === 0) part.chord.forEach((f) => tone(f, 0.035, 1.4, 8.5));
    note(part.melody[step % 4], 0.085);
    step++;
  }
  timer = setTimeout(() => play(), 2000);
}

/** Starts or stops the music. Rejects when the browser won't allow audio, so callers can tell the visitor. */
export async function setMusic(on: boolean) {
  const mine = ++request;
  wanted = on;
  clearTimeout(timer);
  if (!on) {
    publish();
    if (context && master) master.gain.setTargetAtTime(0, context.currentTime, 0.25);
    return;
  }
  try {
    const ctx = ensureContext();
    publish();
    const resumed = ctx.resume();
    if (!master) throw new Error("Audio is not available.");
    master.gain.setTargetAtTime(0.8, ctx.currentTime, 0.8);
    step = 0;
    // Safari can require audio sources to start synchronously in the user gesture.
    play(true);
    await resumed;
    if (mine !== request || !wanted) return;
    if (ctx.state !== "running") throw new Error("Audio is not available.");
    publish();
  } catch (error) {
    if (mine === request) {
      wanted = false;
      clearTimeout(timer);
      if (context && master) master.gain.setTargetAtTime(0, context.currentTime, 0.25);
      publish();
    }
    throw error;
  }
}

/** Plays Pip's short chirp in response to a user interaction. */
export async function playPipChirp() {
  const ctx = ensureContext();
  const resumed = ctx.resume();
  if (!effects) throw new Error("Audio is not available.");

  const now = ctx.currentTime;
  const oscillator = ctx.createOscillator();
  const envelope = ctx.createGain();
  oscillator.connect(envelope);
  envelope.connect(effects);
  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(930, now);
  oscillator.frequency.linearRampToValueAtTime(1420, now + 0.09);
  oscillator.frequency.setValueAtTime(1120, now + 0.14);
  oscillator.frequency.linearRampToValueAtTime(1660, now + 0.23);
  envelope.gain.setValueAtTime(0.0001, now);
  envelope.gain.linearRampToValueAtTime(0.055, now + 0.025);
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
  oscillator.start(now);
  oscillator.stop(now + 0.35);
  try {
    await resumed;
    if (ctx.state !== "running") throw new Error("Audio is not available.");
  } catch (error) {
    envelope.disconnect();
    throw error;
  }
}
