import assert from "node:assert/strict";
import { test } from "node:test";

const { getMusicState, playCue, playPipChirp, setMusic, releaseAudio } =
  await import(new URL("./audio.ts", import.meta.url).href) as typeof import("./audio");

class FakeParam {
  value = 0;
  setValueAtTime() {}
  linearRampToValueAtTime() {}
  exponentialRampToValueAtTime() {}
  setTargetAtTime() {}
}

class FakeNode {
  gain = new FakeParam();
  frequency = new FakeParam();
  threshold = new FakeParam();
  knee = new FakeParam();
  ratio = new FakeParam();
  type = "";
  buffer: unknown;
  connect() {}
  disconnect() {}
}

class FakeAudioContext {
  static instance: FakeAudioContext;
  state = "suspended";
  currentTime = 0;
  sampleRate = 8;
  destination = new FakeNode();
  onstatechange: (() => void) | null = null;
  starts = 0;
  pending: { resolve: () => void; reject: (error: Error) => void }[] = [];

  constructor() {
    FakeAudioContext.instance = this;
  }
  createGain() { return new FakeNode(); }
  createDynamicsCompressor() { return new FakeNode(); }
  createConvolver() { return new FakeNode(); }
  createBuffer(_channels: number, length: number) {
    return { getChannelData: () => new Float32Array(length) };
  }
  createOscillator() {
    const node = new FakeNode();
    return Object.assign(node, { start: () => { this.starts++; }, stop: () => {} });
  }
  async close() { this.state = "closed"; }
  resume() {
    return new Promise<void>((resolve, reject) => {
      this.pending.push({
        resolve: () => {
          this.state = "running";
          this.onstatechange?.();
          resolve();
        },
        reject,
      });
    });
  }
}

test("music and chirps start their sources within the gesture and handle resume failures", async () => {
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const previousDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  Object.defineProperty(globalThis, "window", { configurable: true, value: { AudioContext: FakeAudioContext } });
  Object.defineProperty(globalThis, "document", { configurable: true, value: { hidden: false } });
  try {
    const starting = setMusic(true);
    const ctx = FakeAudioContext.instance;
    assert.equal(getMusicState(), "resume");
    assert.equal(ctx.starts, 6);

    await setMusic(false);
    ctx.pending.shift()!.resolve();
    await starting;
    assert.equal(getMusicState(), "off");

    const failing = setMusic(true);
    assert.equal(ctx.starts, 12);
    ctx.pending.shift()!.reject(new Error("blocked"));
    await assert.rejects(failing, /blocked/);
    assert.equal(getMusicState(), "off");

    const chirp = playPipChirp();
    assert.equal(ctx.starts, 13);
    ctx.pending.shift()!.resolve();
    await chirp;

    const restarting = setMusic(true);
    assert.equal(ctx.starts, 19);
    ctx.pending.shift()!.resolve();
    await restarting;
    assert.equal(getMusicState(), "on");

    ctx.state = "interrupted";
    ctx.onstatechange?.();
    assert.equal(getMusicState(), "resume");
    const resuming = setMusic(true);
    assert.equal(ctx.starts, 25);
    ctx.pending.shift()!.resolve();
    await resuming;
    assert.equal(getMusicState(), "on");
  } finally {
    releaseAudio();
    if (previousWindow) Object.defineProperty(globalThis, "window", previousWindow);
    else Reflect.deleteProperty(globalThis, "window");
    if (previousDocument) Object.defineProperty(globalThis, "document", previousDocument);
    else Reflect.deleteProperty(globalThis, "document");
  }
});

test("muting during decode prevents stale playback and reuses the score on the next gesture", async (t) => {
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const previousDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  const pending = Promise.withResolvers<object>();
  let loops = 0, stops = 0;
  class ScoreContext extends FakeAudioContext {
    decodeAudioData() { return pending.promise; }
    createBufferSource() {
      return Object.assign(new FakeNode(), {
        loop: false,
        start() { if (this.loop) loops++; },
        stop() { stops++; },
      });
    }
  }
  Object.defineProperty(globalThis, "window", { configurable: true, value: { AudioContext: ScoreContext } });
  Object.defineProperty(globalThis, "document", { configurable: true, value: { hidden: false } });
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response(new Uint8Array(8)));
  const start = async () => {
    const ready = setMusic(true);
    FakeAudioContext.instance.pending.shift()!.resolve();
    await ready;
    await new Promise<void>(resolve => setImmediate(resolve));
  };
  try {
    await start();
    await setMusic(false);
    pending.resolve({});
    await new Promise<void>(resolve => setImmediate(resolve));
    assert.equal(loops, 0);
    const ctx = FakeAudioContext.instance;
    playCue("star");
    assert.equal(ctx.starts, 6);
    await start();
    assert.equal(fetch.mock.callCount(), 1);
    assert.equal(loops, 1);
    playCue("star");
    assert.equal(ctx.starts, 15);
    await setMusic(false);
    assert.equal(stops, 1);
  } finally {
    releaseAudio();
    if (previousWindow) Object.defineProperty(globalThis, "window", previousWindow);
    else Reflect.deleteProperty(globalThis, "window");
    if (previousDocument) Object.defineProperty(globalThis, "document", previousDocument);
    else Reflect.deleteProperty(globalThis, "document");
  }
});
