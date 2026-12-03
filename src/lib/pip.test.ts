import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { runInNewContext } from "node:vm";

const html = readFileSync(join(process.cwd(), "public", "pip.html"), "utf8");

function section(start: string, end: string): string {
  const first = html.indexOf(start);
  const last = html.indexOf(end, first);
  assert.ok(first >= 0 && last > first, `Missing Pip section: ${start}`);
  return html.slice(first, last);
}

interface Answer {
  reply: string;
  primary_star: string | null;
  highlight_stars: string[];
  intent: string;
}

interface Knowledge {
  nodes: { id: string; q: string }[];
  notes: Record<string, { reply: string }>;
  answer: (question: string) => Answer;
}

function knowledge(): Knowledge {
  const notes = section("const LEGACY_IDS=", "/* ---------- DOM ---------- */");
  const nodes = section("const BH=", "let seenSet=");
  return runInNewContext(`${notes}\n${nodes}\n({nodes:NODES,notes:TOPIC_NOTES,answer:localAnswer})`) as Knowledge;
}

interface Creature {
  name: string;
  x: number;
  y: number;
}

interface Scene {
  creatures: Creature[];
  trip: () => void;
  motion: Record<string, (u: number, v: number, t: number) => [number, number]>;
  animate: (
    image: { naturalWidth: number; naturalHeight: number },
    state: { frame: { width: number; height: number }; ctx: unknown; time: number; image: unknown; nodes: unknown },
    motion: (u: number, v: number, t: number) => [number, number],
    t: number,
    width: number,
  ) => unknown;
}

function scene(): { scene: Scene; context: { rnd: (min: number, max: number) => number } } {
  const drawing = section("const creatureAnimation=", "function rr(");
  const trip = section("function randomizeWorld()", "function frame(");
  const planets = Array.from({ length: 5 }, () => ({ x: 0, y: 0, r: 0 }));
  const context = {
    document: { createElement: () => ({ getContext: () => ({}) }) },
    console: { warn: () => undefined },
    rnd: (min: number, max: number) => min + Math.random() * (max - min),
    TAU: Math.PI * 2,
    WORLD: { x: -150, y: -100, r: 2700 },
    BH: { x: 1950, y: -950, r: 120 },
    hubs: [],
    hubSlots: [],
    childOffsets: new Map(),
    NODES: [],
    PLANETS: planets,
    planetSlots: planets.map((planet) => ({ x: planet.x, y: planet.y })),
    asteroids: [],
    asteroidSlots: [],
    P: { x: 0, y: 0, vx: 0, vy: 0, wave: 0 },
    cam: { x: 0, y: 0 },
    AP: { target: null, queue: [] },
    trail: [],
    parts: [],
    nearN: null,
    E: { near: { classList: { remove: () => undefined } } },
    rings: [],
    RM: true,
    toast: () => undefined,
  };
  const result = runInNewContext(
    `${drawing}\n${trip}\n({creatures:zodiacCreatures,trip:blackHoleTrip,motion:CREATURE_MOTION,animate:animateCreature})`,
    context,
  ) as Scene;
  return { scene: result, context };
}

function assertSpaced(creatures: Creature[]): void {
  for (let i = 0; i < creatures.length; i++) {
    for (let j = 0; j < i; j++) {
      assert.ok(
        Math.abs(creatures[i].x - creatures[j].x) >= 2300 ||
          Math.abs(creatures[i].y - creatures[j].y) >= 1500,
        `${creatures[i].name} overlaps ${creatures[j].name}`,
      );
    }
  }
}

describe("Pip's knowledge", () => {
  it("answers each star's own question with its distinct topic", () => {
    const { nodes, notes, answer } = knowledge();
    assert.equal(nodes.length, 22);
    assert.equal(new Set(nodes.map((node) => notes[node.id].reply)).size, nodes.length);
    for (const node of nodes) {
      const result = answer(node.q);
      assert.equal(result.primary_star, node.id);
      assert.equal(result.reply, notes[node.id].reply);
    }
  });

  it("answers professional questions and routes unknown or private requests to contact", () => {
    const { answer } = knowledge();
    assert.equal(answer("How does Akhil address accessibility problems?").primary_star, "accessibility");
    assert.equal(answer("What is UX Architect?").primary_star, "ux-architect");
    assert.match(answer("Tell me about Systech experience").reply, /Systech/);
    assert.equal(answer("How can I contact Akhil?").intent, "hiring_fit");
    assert.equal(answer("What is his salary?").intent, "off_limits");
    assert.equal(answer("What is his favorite movie?").intent, "unknown");
  });

  it("answers general questions, shares public contact details and keeps topics ahead of small talk", () => {
    const { answer, notes } = knowledge();
    for (const q of ["hi", "Hello!", "thanks", "what is Pip?", "tell me about yourself", "where is he located?", "is he open to remote work?", "what tools does he use"]) {
      assert.notEqual(answer(q).reply, answer("What is his favorite movie?").reply, q);
    }
    assert.match(answer("What is his email?").reply, /akhil\.vang@gmail\.com/);
    assert.match(answer("phone number?").reply, /341\) 345-7337/);
    assert.match(answer("Is he on LinkedIn?").reply, /linkedin\.com\/in\/akvanga/);
    assert.match(answer("where does he live").reply, /Sacramento/);
    assert.equal(answer("hi").highlight_stars.length, 0);
    assert.equal(answer("hi, what did Akhil do at United Airlines?").primary_star, "united");
    assert.equal(answer("What is his home address?").intent, "off_limits");
    assert.deepEqual(Object.keys(notes).filter((id) => /^(origin|generative-ui|priority-strip|metrics|gaming-pc)$/.test(id)), []);
  });

  it("answers the basic about-Akhil questions without falling back and keeps specific topics ahead of overviews", () => {
    const { answer } = knowledge();
    const none = answer("What is his favorite movie?").reply;
    for (const q of ["what does Akhil do", "where did he study", "what projects has he done", "where has he worked", "can he work remotely", "what are his skills", "does he have a resume", "what does Pip stand for"]) {
      assert.notEqual(answer(q).reply, none, q);
    }
    assert.match(answer("what does Pip stand for").reply, /Personal Intelligence Probe/);
    assert.equal(answer("where did he study").primary_star, "education");
    assert.equal(answer("what has he worked on at Quest").primary_star, "quest");
    assert.equal(answer("any case study on Axiom").primary_star, "axiom-hub");
    assert.doesNotMatch(answer("what is his salary").reply, /address/);
  });
});

describe("Pip's world data", () => {
  it("keeps the five planets that the black-hole trip reshuffles", () => {
    const planets = runInNewContext(`const SPREAD=1;${section("const PLANETS=[", "/* ---------- sprites")};PLANETS`) as { x: number }[];
    assert.equal(planets.length, 5);
  });
});

describe("Pip's depth layers", () => {
  it("projects stable stars at different depths as the camera moves and zooms", () => {
    const context = {
      cam: { x: 0, y: 0 }, VX: 600, VY: 400, ZS: 1, cw: 1200, ch: 800,
      hs: (x: number, y: number) => {
        const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
        return value - Math.floor(value);
      },
    };
    const world = runInNewContext(
      `${section("const depthProject=", "function drawDepthStars")}\n({depthProject,depthStars,forEachDepthStar})`,
      context,
    ) as {
      depthProject: (x: number, y: number, depth: number) => { x: number; y: number };
      depthStars: { depth: number; front: boolean }[];
      forEachDepthStar: (layer: unknown, visit: (point: { x: number; y: number }, choice: number) => void) => void;
    };
    const near = world.depthStars.find((layer) => layer.front)!;
    const far = world.depthStars[0];
    const positions = (layer: unknown) => {
      const points = new Map<number, { x: number; y: number }>();
      world.forEachDepthStar(layer, (point, choice) => points.set(choice, point));
      return points;
    };
    const before = positions(near);
    assert.ok(before.size > 10);
    context.cam.x = 40;
    const after = positions(near);
    let shared = 0;
    for (const [id, point] of before) {
      const moved = after.get(id);
      if (!moved) continue;
      assert.ok(Math.abs(moved.x - point.x + 40 * near.depth) < 1e-8);
      assert.equal(moved.y, point.y);
      shared++;
    }
    assert.ok(shared > 10);
    assert.ok(near.depth > 1 && far.depth < 1);
    const nearPoint = world.depthProject(100, 100, near.depth);
    const farPoint = world.depthProject(100, 100, far.depth);
    assert.ok(Math.abs(nearPoint.x - context.VX) > Math.abs(farPoint.x - context.VX));
    context.ZS = 2;
    assert.equal(world.depthProject(100, 100, near.depth).x - context.VX, 2 * (nearPoint.x - context.VX));
  });
});

describe("Pip's space creatures", () => {
  it("gives every creature its own finite motion and renders it as a mesh", () => {
    const { scene: world } = scene();
    const names = world.creatures.map((creature) => creature.name);
    assert.deepEqual(Object.keys(world.motion).sort(), [...names].sort());

    const signatures = new Set<string>();
    for (const name of names) {
      let peak = 0;
      const samples: string[] = [];
      for (let t = 0; t < 12; t += 0.37) {
        for (let u = 0; u <= 1; u += 0.1) {
          for (let v = 0; v <= 1; v += 0.1) {
            const [du, dv] = world.motion[name](u, v, t);
            assert.ok(Number.isFinite(du) && Number.isFinite(dv), `${name} is not finite`);
            peak = Math.max(peak, Math.abs(du), Math.abs(dv));
            if (t < 2) samples.push(`${du.toFixed(4)},${dv.toFixed(4)}`);
          }
        }
      }
      assert.ok(peak > 0.02 && peak < 0.35, `${name} motion is out of range: ${peak}`);
      signatures.add(samples.join("|"));
    }
    assert.equal(signatures.size, 12);

    const draws: number[] = [];
    const ctx = { setTransform: () => undefined, clearRect: () => undefined, drawImage: () => draws.push(1) };
    const state = { frame: { width: 0, height: 0 }, ctx, time: -1, image: null, nodes: null };
    const image = { naturalWidth: 800, naturalHeight: 460 };
    assert.equal(world.animate(image, state, world.motion.aries, 1, 400), state.frame);
    assert.equal(draws.length, 26 * 15);
    assert.ok(state.frame.width > 400 && state.frame.height > 230);
    world.animate(image, state, world.motion.aries, 1.01, 400);
    assert.equal(draws.length, 26 * 15);
  });

  it("moves all twelve spaced zodiac creatures on each black-hole trip", () => {
    const { scene: world } = scene();
    assert.equal(world.creatures.length, 12);
    assert.equal(new Set(world.creatures.map((creature) => creature.name)).size, 12);
    assert.ok(world.creatures.some((creature) => creature.name === "cancer"));
    assertSpaced(world.creatures);

    for (let i = 0; i < 200; i++) {
      const previous = world.creatures.map(({ x, y }) => ({ x, y }));
      world.trip();
      assertSpaced(world.creatures);
      world.creatures.forEach((creature, index) => {
        assert.ok(Math.hypot(creature.x - previous[index].x, creature.y - previous[index].y) >= 1000);
      });
    }
  });

  it("keeps the fallback layout spaced and moves each creature", () => {
    const { scene: world, context } = scene();
    const previous = world.creatures.map(({ x, y }) => ({ x, y }));
    context.rnd = () => 0;
    world.trip();
    assertSpaced(world.creatures);
    world.creatures.forEach((creature, index) => {
      assert.ok(Math.hypot(creature.x - previous[index].x, creature.y - previous[index].y) >= 1000);
    });
  });

  interface VoiceButton {
    attributes: Record<string, string>;
    title: string;
    textContent: string;
    hidden: boolean;
    onclick: (() => void) | null;
    setAttribute: (name: string, value: string | boolean) => void;
  }

  function voiceButton(): VoiceButton {
    return {
      attributes: {},
      title: "",
      textContent: "",
      hidden: false,
      onclick: null,
      setAttribute(name, value) {
        this.attributes[name] = String(value);
      },
    };
  }

  class FakeRecognition {
    starts = 0;
    stops = 0;
    failStop = false;
    onstart: (() => void) | null = null;
    onend: (() => void) | null = null;
    onerror: ((event: { error: string }) => void) | null = null;
    onresult: ((event: { results: { transcript: string }[][] }) => void) | null = null;

    start() {
      this.starts++;
    }

    stop() {
      if (this.failStop) throw new Error("stop failed");
      this.stops++;
    }
  }

  function voiceFixture(backend: "browser" | "dictation") {
    const mic = voiceButton();
    const live = voiceButton();
    const voice = voiceButton();
    const input = { value: "" };
    const stat = { textContent: "", className: "" };
    const messages: string[] = [];
    const notifications: string[] = [];
    const timers: { callback: () => void; delay: number }[] = [];
    let recognition: FakeRecognition | null = null;
    const saveRecognition = (instance: FakeRecognition) => { recognition = instance; };
    let onDictState: ((event: { state: string }) => void) | null = null;
    const dictation = {
      starts: 0,
      stops: 0,
      failStart: false,
      failStop: false,
      start() { this.starts++; return this.failStart ? Promise.reject(new Error("start failed")) : Promise.resolve(); },
      stop() { this.stops++; return this.failStop ? Promise.reject(new Error("stop failed")) : Promise.resolve(); },
      onPartial() {},
      onFinal() {},
      onState(handler: (event: { state: string }) => void) { onDictState = handler; },
    };
    const window = backend === "browser"
      ? {
          SpeechRecognition: class extends FakeRecognition {
            constructor() {
              super();
              saveRecognition(this);
            }
          },
          speechSynthesis: { cancel() {} },
        }
      : {
          claude: { use: (name: string) => Promise.resolve(name === "dictation" ? dictation : null) },
          speechSynthesis: { cancel() {} },
        };
    const buttons: Record<string, VoiceButton> = { "#vt": voice, "#lv": live };
    const context = {
      window,
      $: (selector: string) => buttons[selector],
      E: { mic, inp: input, stat },
      store: { get: () => null, set: () => undefined },
      CFG: { voice: "airy" },
      toast: (message: string) => notifications.push(message),
      ask: (message: string) => messages.push(message),
      console: { error: () => undefined },
      setTimeout: (callback: () => void, delay: number) => { timers.push({ callback, delay }); return timers.length; },
      clearTimeout: () => undefined,
    };
    const code = section("let tts=null", "/* ---------- chat ---------- */");
    const api = runInNewContext(
      `${code}\n({initCaps,setLive,state:()=>({listening,micStarting,stopRequested,liveOn})})`,
      context,
    ) as {
      initCaps: () => Promise<void>;
      setLive: (value: boolean) => void;
      state: () => { listening: boolean; micStarting: boolean; stopRequested: boolean; liveOn: boolean };
    };
    return {
      api, mic, input, messages, notifications, dictation, timers,
      recognition() { assert.ok(recognition); return recognition; },
      dictState(state: string) { assert.ok(onDictState); onDictState({ state }); },
    };
  }

  describe("Pip's microphone", () => {
    it("toggles listening off and turns off live voice", async () => {
      const fixture = voiceFixture("browser");
      await fixture.api.initCaps();
      const rec = fixture.recognition();
      fixture.mic.onclick?.();
      assert.equal(fixture.mic.attributes["aria-pressed"], "true");
      rec.onstart?.();
      fixture.mic.onclick?.();
      assert.equal(rec.stops, 1);
      rec.onend?.();
      assert.equal(fixture.mic.attributes["aria-pressed"], "false");
      assert.equal(fixture.mic.title, "Turn microphone on");

      fixture.api.setLive(true);
      rec.onstart?.();
      fixture.mic.onclick?.();
      assert.equal(fixture.api.state().liveOn, false);
      assert.equal(rec.stops, 2);
      rec.onend?.();
      assert.equal(fixture.mic.attributes["aria-pressed"], "false");
    });

    it("stops a delayed start instead of leaving the microphone on", async () => {
      const fixture = voiceFixture("dictation");
      await fixture.api.initCaps();
      fixture.api.setLive(true);
      fixture.mic.onclick?.();
      assert.equal(fixture.api.state().liveOn, false);
      assert.equal(fixture.api.state().stopRequested, true);
      fixture.dictState("listening");
      assert.equal(fixture.dictation.stops, 1);
      fixture.dictState("idle");
      assert.equal(fixture.mic.attributes["aria-pressed"], "false");
    });

    it("stops a delayed browser start and ignores late callbacks after an error", async () => {
      const fixture = voiceFixture("browser");
      await fixture.api.initCaps();
      const rec = fixture.recognition();
      fixture.mic.onclick?.();
      fixture.mic.onclick?.();
      rec.onstart?.();
      assert.equal(rec.stops, 1);
      rec.onend?.();
      fixture.mic.onclick?.();
      rec.onerror?.({ error: "not-allowed" });
      rec.onstart?.();
      assert.equal(fixture.mic.attributes["aria-pressed"], "false");
    });

    it("submits captured speech and does not restart after live voice is disabled", async () => {
      const fixture = voiceFixture("browser");
      await fixture.api.initCaps();
      const rec = fixture.recognition();
      fixture.mic.onclick?.();
      rec.onstart?.();
      rec.onresult?.({ results: [[{ transcript: "Hello Pip" }]] });
      rec.onend?.();
      assert.deepEqual(fixture.messages, ["Hello Pip"]);

      fixture.api.setLive(true);
      rec.onstart?.();
      rec.onend?.();
      const restart = fixture.timers.find((timer) => timer.delay === 600);
      assert.ok(restart);
      fixture.mic.onclick?.();
      restart.callback();
      assert.equal(rec.starts, 2);
      assert.equal(fixture.api.state().liveOn, false);
    });

    it("reports microphone errors without discarding typed text", async () => {
      const fixture = voiceFixture("browser");
      await fixture.api.initCaps();
      const rec = fixture.recognition();
      fixture.input.value = "Draft message";
      fixture.mic.onclick?.();
      rec.onerror?.({ error: "not-allowed" });
      assert.equal(fixture.input.value, "Draft message");
      assert.equal(fixture.mic.attributes["aria-pressed"], "false");
      assert.match(fixture.notifications[0], /permissions/i);

      fixture.mic.onclick?.();
      rec.onstart?.();
      rec.failStop = true;
      fixture.mic.onclick?.();
      assert.equal(fixture.mic.attributes["aria-pressed"], "true");
      assert.match(fixture.notifications[1], /unable to stop/i);
    });

    it("reports dictation start and stop failures", async () => {
      const fixture = voiceFixture("dictation");
      await fixture.api.initCaps();
      fixture.input.value = "Draft message";
      fixture.dictation.failStart = true;
      fixture.mic.onclick?.();
      await Promise.resolve();
      assert.equal(fixture.input.value, "Draft message");
      assert.equal(fixture.mic.attributes["aria-pressed"], "false");
      assert.match(fixture.notifications[0], /permissions/i);

      fixture.dictation.failStart = false;
      fixture.mic.onclick?.();
      fixture.dictState("listening");
      fixture.dictation.failStop = true;
      fixture.mic.onclick?.();
      await Promise.resolve();
      assert.equal(fixture.mic.attributes["aria-pressed"], "true");
      assert.match(fixture.notifications[1], /unable to stop/i);
    });
  });
});
