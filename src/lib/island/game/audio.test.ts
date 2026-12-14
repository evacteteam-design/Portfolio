import assert from "node:assert/strict";
import { test } from "node:test";

const { getMusicState, playPipChirp, setMusic } =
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
    await setMusic(false);
    if (previousWindow) Object.defineProperty(globalThis, "window", previousWindow);
    else Reflect.deleteProperty(globalThis, "window");
    if (previousDocument) Object.defineProperty(globalThis, "document", previousDocument);
    else Reflect.deleteProperty(globalThis, "document");
  }
});
