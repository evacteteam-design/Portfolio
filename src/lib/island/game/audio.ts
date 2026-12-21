"use client";

import { ISLAND_SCORE } from "../assets";

// Start in the gesture. The D-major introduction doubles as a fallback
// arrangement on slow connections or if the recorded track can't be decoded.

const MUSIC = [
  { chord: [146.83, 185, 220, 293.66], melody: [440, 369.99, 293.66, 369.99] },
  { chord: [123.47, 146.83, 185, 246.94], melody: [493.88, 369.99, 293.66, 246.94] },
  { chord: [98, 146.83, 196, 246.94], melody: [392, 493.88, 440, 369.99] },
  { chord: [110, 146.83, 220, 277.18], melody: [440, 329.63, 277.18, 293.66] },
];

export type MusicState = "off" | "on" | "resume";

let context: AudioContext | null = null;
let master: GainNode | null = null;
let score: Promise<AudioBuffer> | null = null;
let track: AudioBufferSourceNode | null = null;
let grain: AudioBuffer | null = null;
let lastStep = -1;
let splash: AudioBuffer | null = null;
let nextSplash = 0;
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
  reverb = convolver;
  return ctx;
}

function tone(frequency: number, volume: number, attack: number, duration: number, delay = 0) {
  if (!context || !master || !reverb) return;
  const now = context.currentTime + delay;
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

// AudioBufferSource loops at sample boundaries. Share one decode across rapid
// on/off toggles, and never revive a stale request when the network returns.
async function playScore(ctx: AudioContext, mine: number) {
  if (!ctx.decodeAudioData) return;
  try {
    score ??= fetch(ISLAND_SCORE).then(response => {
      if (!response.ok) throw new Error("Score unavailable");
      return response.arrayBuffer();
    }).then(bytes => ctx.decodeAudioData(bytes));
    const buffer = await score;
    if (mine !== request || !wanted || !master) return;
    const source = ctx.createBufferSource();
    const mix = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    mix.gain.value = .34;
    source.connect(mix);
    mix.connect(master);
    source.start();
    track = source;
    clearTimeout(timer);
  } catch {
    if (ctx === context) score = null; // Keep the synthesized music playing. Retry on the next gesture.
  }
}

export function syncAudioVisibility() {
  if (!context || !master) return;
  const audible = wanted && !document.hidden;
  master.gain.setTargetAtTime(audible ? .8 : 0, context.currentTime, audible ? .35 : .04);
}

function stopTrack() {
  syncAudioVisibility();
  if (track && context) {
    track.stop(context.currentTime + .18);
    track = null;
  }
}

/** Release the decoded recording and convolution buffers when leaving Drift. */
export function releaseAudio() {
  void setMusic(false);
  if (context) {
    context.onstatechange = null;
    void context.close().catch(() => { });
  }
  context = null;
  master = null;
  reverb = null;
  grain = null;
  splash = null;
  nextSplash = 0;
  score = null;
  lastStep = -1;
}

/** Starts or stops the music. Rejects when the browser won't allow audio, so callers can tell the visitor. */
export async function setMusic(on: boolean) {
  const mine = ++request;
  wanted = on;
  clearTimeout(timer);
  if (!on) {
    publish();
    stopTrack();
    return;
  }
  try {
    const ctx = ensureContext();
    publish();
    const resumed = ctx.resume();
    if (!master) throw new Error("Audio is not available.");
    syncAudioVisibility();
    step = 0;
    // Safari can require audio sources to start synchronously in the user gesture.
    if (!track) play(true);
    await resumed;
    if (mine !== request || !wanted) return;
    if (ctx.state !== "running") throw new Error("Audio is not available.");
    publish();
    if (!track) void playScore(ctx, mine);
  } catch (error) {
    if (mine === request) {
      wanted = false;
      clearTimeout(timer);
      stopTrack();
      publish();
    }
    throw error;
  }
}

export function playCue(name: "discover" | "focus" | "star" | "travel" | "door" | "scopeIn" | "scopeOut") {
  if (state !== "on" || document.hidden) return;
  if (name === "scopeIn" || name === "scopeOut") {
    // A soft, mirrored swell under the moment the glass fills with starlight.
    const entering = name === "scopeIn";
    const chord = [293.66, 440, 659.25, 880];
    if (!entering) chord.reverse();
    chord.forEach((hz, i) => tone(hz, .016 * Math.sqrt(293.66 / hz), entering ? .42 : .24,
      entering ? 2.1 : 1.45, i * .11));
    return;
  }
  if (name === "door") {
    tone(122, .074, .003, .18);
    tone(179, .028, .004, .12, .065);
    return;
  }
  const notes = {
    discover: [587.33, 739.99, 880, 1174.66],
    focus: [440, 659.25],
    star: [880, 1174.66, 1479.98],
    travel: [369.99, 493.88, 587.33],
  }[name];
  notes.forEach((hz, i) => tone(hz, .036 / (1 + i * .45), .013, 1.15, i * .104));
}

/** Soft, overlapping washes along the hull. Wind up with actual speed, then die away. */
export function playBowWash(speed: number) {
  if (!context || !master || state !== "on" || document.hidden || speed < .45) return;
  const ctx = context;
  const now = ctx.currentTime;
  if (now < nextSplash) return;
  const strength = Math.min(1, speed / 13);
  nextSplash = now + .86 - .39 * strength + Math.random() * .26;
  if (!splash) {
    splash = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 3), ctx.sampleRate);
    const samples = splash.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  const wave = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  const pan = ctx.createStereoPanner();
  wave.buffer = splash;
  pan.pan.value = (Math.random() - .5) * 1.25;
  filter.type = "lowpass";
  filter.Q.value = .3;
  filter.frequency.setValueAtTime(320, now);
  filter.frequency.exponentialRampToValueAtTime(840 + strength * 1450, now + .29);
  filter.frequency.exponentialRampToValueAtTime(260, now + 1.4);
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(.027 + .064 * strength, now + .31);
  gain.gain.exponentialRampToValueAtTime(.0001, now + 1.65);
  wave.connect(filter).connect(gain).connect(pan).connect(master);
  wave.start(now, Math.random(), 1.7);
}

/** Short, filtered grains with a different heel resonance for each surface. */
export function playStep(surface: "grass" | "stone" | "sand" | "wood") {
  if (!context || !master || state !== "on" || document.hidden) return;
  const ctx = context;
  const now = ctx.currentTime;
  if (now - lastStep < .16) return;
  lastStep = now;
  if (!grain) {
    grain = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .45), ctx.sampleRate);
    const samples = grain.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = grain;
  const pitch = .88 + Math.random() * .24;
  const soft = surface === "grass" || surface === "sand";
  const cutoff = { grass: 1740, stone: 1020, sand: 820, wood: 460 }[surface] * pitch;
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(cutoff, now);
  filter.frequency.exponentialRampToValueAtTime(190, now + .13);
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(soft ? .085 : .14, now + .009);
  gain.gain.exponentialRampToValueAtTime(.0001, now + (soft ? .24 : .14));
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start(now, Math.random() * .18, .25);
  if (!soft) tone((surface === "wood" ? 108 : 162) * pitch, .026, .005, .13);
}

/** Plays Pip's short chirp in response to a user interaction. */
export async function playPipChirp() {
  const ctx = ensureContext();
  const resumed = ctx.resume();
  if (!master) throw new Error("Audio is not available.");

  const now = ctx.currentTime;
  const oscillator = ctx.createOscillator();
  const envelope = ctx.createGain();
  oscillator.connect(envelope);
  envelope.connect(master);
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

/** Short, spatially panned surface sounds. All share the user's music mute bus. */
export function seaCue(kind: "whistle" | "timber" | "splash", pan = 0) {
  if (!context || !master || state !== "on" || document.hidden) return;
  const ctx = context, now = ctx.currentTime, gain = ctx.createGain(), stereo = ctx.createStereoPanner();
  stereo.pan.value = pan;
  const len = kind === "timber" ? 1.82 : kind === "splash" ? .71 : .47;
  if (kind === "splash" && splash) {
    const water = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
    water.buffer = splash; filter.type = "bandpass"; filter.Q.value = .49;
    filter.frequency.setValueAtTime(1900, now);
    filter.frequency.exponentialRampToValueAtTime(294, now + len);
    water.connect(filter).connect(gain);
    water.start(now, .11, len);
  } else {
    const tone = ctx.createOscillator();
    const low = kind === "timber";
    tone.type = low ? "triangle" : "sine";
    tone.frequency.setValueAtTime(low ? 132 : 1000, now);
    tone.frequency.exponentialRampToValueAtTime(low ? 64 : 1874, now + len * .39);
    tone.frequency.exponentialRampToValueAtTime(low ? 42 : 1180, now + len);
    tone.connect(gain);
    tone.start(now); tone.stop(now + len);
  }
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(kind === "whistle" ? .014 : .106, now + .054);
  gain.gain.exponentialRampToValueAtTime(.0001, now + len);
  gain.connect(stereo).connect(master);
}
