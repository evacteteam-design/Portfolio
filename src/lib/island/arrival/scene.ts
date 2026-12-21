import { Voyage, arrivalDuration, type NavState, type Encounter, type Helm } from "./voyage";
import { Sailing } from "./sailing";
import { ARRIVAL_ART, SAIL_ART } from "../assets";
import { camera, clamp, ease, landscape, portrait, tallRatio, type Point } from "./frame";
import { departureLayout, lens, screen, telescopeShot, world, type Lens } from "./camera";
import { fly } from "./flight";
import { garden, sailboat, water, waterMask } from "./harbour";
import { bindPose } from "./pose";
import { playCue, playStep, seaCue, playBowWash } from "../game/audio";
import {
  advance,
  choose,
  progress,
  start,
  toggleTimeOfDay,
  isDecision,
  walkTime,
  type Choice,
  type Shot,
  type Visit,
} from "./journey";
import { Walker, places, stops, type Place } from "./walk";
import { followPath, hasWalk, pathLens, type WalkId } from "./pathCamera";
import { createNightLights, projectAtNight } from "./nightLights";
import { nightfall } from "./nightfall";
import { board, studio, monitor, shadows, drawMap, oceanEdge } from "./sets";

const { stage, runway, studio: room, workbench, stargazer, haven, boat } = ARRIVAL_ART;
const sources = [stage, runway, room, workbench, stargazer, haven, haven];
type Elements = {
  canvas: HTMLCanvasElement;
  actor: HTMLElement;
  caption: HTMLElement;
  bar: HTMLElement;
  pins: HTMLElement;
};
type Events = {
  visit: (state: Visit) => void;
  near: (place: Place | null) => void;
  arrive: (place: Place) => void;
  sailing: (nav: NavState | null) => void;
  status: (s: "ready" | "error") => void;
};

export function mountJourney({ canvas, actor, caption, bar, pins }: Elements, events: Events) {
  const c = canvas.getContext("2d", { alpha: false })!;
  if (!c) throw Error("Unable to start the island");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const pose = bindPose(actor),
    masks = [waterMask(false), waterMask(true)];
  const walker = new Walker(),
    images = new Map<string, HTMLImageElement>();
  const promises = new Map<string, Promise<void>>();
  const splash: { x: number; y: number; at: number }[] = [];
  const prev = document.createElement("canvas");
  const reflection = document.createElement("canvas");
  reflection.width = 640;
  reflection.height = 200;
  let width = 0,
    height = 0,
    ratio = 1,
    time = 0,
    age = 0,
    last = 0,
    frame = 0,
    waiting = true,
    disposed = false;
  let nightMix = 0;
  let lights: ReturnType<typeof createNightLights> | undefined;
  let state = start(0, { paused: reduce.matches }),
    near: Place | null = null,
    blocked = false;
  let mouseX = 0,
    mouseY = 0,
    panX = 0,
    panY = 0,
    sample = 0;
  let inspecting = false,
    sampleAge = 0;
  const followAt: Point = [...walker.pos];
  type Anchor = { x: number; y: number; scale: number };
  let lastActor: Anchor | null = null,
    origin: Anchor | null = null;
  let cameraView: Lens = { x: 0, y: 0, scale: 1 },
    wave = -10,
    cut = 2,
    changingBoat = false,
    stride = 0;
  let land: HTMLImageElement, skiff: HTMLImageElement;
  let version = 0;
  let sea: Sailing | null = null;
  let reported: NavState | null = null;
  const publish = () => {
    if (!sea) return;
    const v = sea.trip;
    if (
      reported &&
      reported.helm === v.helm &&
      reported.leg === v.leg &&
      reported.paused === v.paused &&
      reported.destination === v.destination &&
      reported.pod === v.visited.pod &&
      reported.wreck === v.visited.wreck
    )
      return;
    reported = v.status;
    events.sailing(reported);
  };
  const transition = (boatChange = false) => {
    changingBoat = boatChange;
    cut = !land || reduce.matches ? 2 : 0;
    if (cut === 0) {
      prev.width = canvas.width;
      prev.height = canvas.height;
      prev.getContext("2d")!.drawImage(canvas, 0, 0);
    }
  };
  function load(src: string) {
    if (!promises.has(src)) {
      const image = new Image();
      image.src = src;
      promises.set(
        src,
        image.decode().then(() => {
          images.set(src, image);
        }),
      );
    }
    return promises.get(src)!;
  }
  function update(value: Visit) {
    if (value.night && !lights && images.has(haven)) lights = createNightLights(images.get(haven)!);
    state = value;
    events.visit(value);
  }
  function preloadIsland() {
    for (const url of new Set(sources)) void load(url).catch(() => promises.delete(url));
  }
  function arrive() {
    void embark(true, true).catch(() => jump(0, false));
  }
  async function embark(auto: boolean, arrival = false) {
    const id = ++version;
    waiting = true;
    walker.stop();
    try {
      const { sea: water, mariner, reef, wraith, mantle } = SAIL_ART;
      await Promise.all([haven, boat, ...Object.values(SAIL_ART)].map(load));
      if (disposed || version !== id) return false;
      transition(true);
      const trip = new Voyage(auto, seaCue, arrival);
      trip.paused = arrival && reduce.matches;
      sea = new Sailing(trip, {
        haven: images.get(haven)!,
        sea: images.get(water)!,
        mariner: images.get(mariner)!,
        reef: images.get(reef)!,
        wraith: images.get(wraith)!,
        mantle: images.get(mantle)!,
      });
      if (arrival) {
        land = images.get(haven)!;
        skiff = images.get(boat)!;
        preloadIsland();
        events.status("ready");
      }
      waiting = blocked = false;
      last = 0;
      publish();
      playCue("travel");
      paint();
      return true;
    } catch {
      if (!disposed && version === id) {
        waiting = false;
        for (const src of Object.values(SAIL_ART)) if (!images.has(src)) promises.delete(src);
        throw Error("Unable to load sailing artwork");
      }
      return false;
    }
  }
  function dock() {
    if (!sea || waiting) return;
    walker.stop();
    walker.pos = [...places.pier.at];
    walker.facing = 1;
    walker.back = false;
    followAt[0] = walker.pos[0];
    followAt[1] = walker.pos[1];
    if (sea.trip.arrival) jump(0, false);
    else jump(6, true);
  }
  function helm(mode: Helm) {
    walker.stop();
    sea?.trip.setHelm(mode);
    publish();
  }
  function pauseSail() {
    if (!sea) return;
    walker.stop();
    sea.trip.paused = !sea.trip.paused;
    publish();
  }
  function placeOnTrail(id: WalkId, t: number) {
    const here = followPath(id, t);
    walker.pos = [...here.feet];
    walker.step = here.step;
    walker.facing = here.facing;
    walker.back = here.back;
    walker.walking = here.moving;
    followAt[0] = walker.pos[0];
    followAt[1] = walker.pos[1];
  }
  function jump(
    shot: Shot,
    free = state.free,
    walking = !free && hasWalk(shot) && state.shot + 1 === shot && !reduce.matches,
  ) {
    const id = ++version;
    waiting = true;
    walker.stop();
    const src = walking ? haven : shot === 0 && width / height < tallRatio ? portrait.src : sources[shot];
    Promise.all([load(src), load(boat)])
      .then(() => {
        if (disposed || version !== id) return;
        const first = !land;
        const docking = !!sea;
        origin =
          !docking &&
          (walking || state.walking) &&
          (state.walking || state.shot < 3) &&
          (walking || shot < 3 || shot === 6)
            ? lastActor
            : null;
        transition(docking);
        if (sea) {
          sea = null;
          reported = null;
          events.sailing(null);
        }
        if (shot === 5 || shot === 6) {
          for (const src of Object.values(SAIL_ART)) void load(src).catch(() => promises.delete(src));
        }
        land = images.get(src)!;
        skiff = images.get(boat)!;
        age = docking && shot === 6 ? 1.3 : 0;
        inspecting = false;
        wave = -10;
        sample = sampleAge = 0;
        last = 0;
        splash.length = 0;
        if (!free && hasWalk(shot)) placeOnTrail(shot, walking ? 0 : walkTime[shot]);
        if (shot === 5) {
          walker.pos = [...places.pier.at];
          walker.back = false;
          walker.facing = 1;
          wave = time;
        }
        if (shot === 0) {
          walker.pos = [...places.pier.at];
          walker.back = true;
          followAt[0] = walker.pos[0];
          followAt[1] = walker.pos[1];
        }
        waiting = false;
        const next = start(shot, { free, paused: reduce.matches && shot !== 6, walking, night: state.night });
        nightMix = Number(next.night);
        update(next);
        if (first) {
          events.status("ready");
          preloadIsland();
        } else {
          if (!walking) playCue(shot === 2 ? "door" : shot === 5 ? "star" : "travel");
        }
        paint();
      })
      .catch(() => {
        if (!disposed && version === id) events.status("error");
      });
  }
  function actorAt(x: number, y: number, s: number, face: number, move = false, away = false) {
    let [px, py] = screen(cameraView, [x, y]);
    let k = s * cameraView.scale;
    if (origin && cut < 0.6) {
      const retain = 1 - ease(0, 0.6, cut);
      px += (origin.x - px) * retain;
      py += (origin.y - py) * retain;
      k += (origin.scale - k) * retain;
      actor.style.opacity = "1";
    }
    lastActor = { x: px, y: py, scale: k };
    const action = time - wave < 4.5 ? time - wave : state.shot === 0 ? (reduce.matches ? 1.63 : age) : 6;
    pose(time, action, walker.step, move, away);
    shadows(c, x, y, s, 1 - ease(.16, .36, approach));
    actor.style.transform = `translate3d(${px - 113 * k * face}px,${py - 293 * k}px,0) scale(${k * face},${k})`;
  }
  function drawPier() {
    const tall = land === images.get(portrait.src),
      art = tall ? portrait : landscape;
    const { x, y } = cameraView,
      d = ratio * cameraView.scale;
    // On ultrawide screens continue just the clear open water to the left.
    if (x < 0) {
      c.save();
      for (let i = 0; i < -x / 270; i++) {
        c.setTransform((i % 2 ? 1 : -1) * d, 0, 0, d, (-x - 270 * (i + (i % 2))) * d, -y * d);
        c.drawImage(land, 0, 0, 271, land.height, 0, 0, 271, land.height);
      }
      c.restore();
    }
    c.drawImage(land, 0, 0);
    const mask = masks[Number(tall)];
    water(c, art, mask, time, x);
    if (splash.length) {
      c.save();
      c.clip(mask);
      c.strokeStyle = "#e5fffd";
      for (const hit of splash) {
        for (let i = 0; i < 3; i++) {
          const t = time - hit.at - i * 0.14;
          if (t < 0 || t >= 1) continue;
          const r = 3 + 76 * (1 - (1 - t) ** 2);
          c.lineWidth = 4 - 2 * t;
          c.globalAlpha = 0.85 * (1 - t);
          c.beginPath();
          c.ellipse(hit.x, hit.y, r, r * 0.39, 0, 0, Math.PI * 2);
          c.stroke();
        }
      }
      c.restore();
      if (time - splash[0].at > 1.3) splash.shift();
    }
    sailboat(c, art, skiff, time);
    garden(c, art, time);

    const beat = reduce.matches ? 1.63 : age;
    fly(c, art, x, beat);
    actorAt(art.feet[0], art.feet[1], art.actorScale, 1);
    const appear =
      beat < 2.32 ? ease(0.36, 0.9, beat) * (1 - ease(2.12, 2.32, beat)) : ease(2.32, 2.58, beat);
    const line = beat < 2.32 ? "Hi, I’m Akhil." : "Which design would you ship?";
    if (caption.textContent !== line) caption.textContent = line;
    caption.style.opacity = String(appear);
    caption.style.transform = `translateY(${(1 - appear) * 13}px)`;
  }
  let approach = 0;
  function paint() {
    if (!land || !width || !height) return;
    const { shot, walking } = state,
      calm = reduce.matches;
    const tall = land === images.get(portrait.src);
    cameraView =
      walking && hasWalk(shot)
        ? pathLens(shot, age, width, height)
        : shot === 0
          ? camera(width, height, tall, calm ? 4.6 : age, panX, panY)
          : lens(shot, width, height, inspecting ? Math.max(2.7, age) : age, calm, followAt);
    if (approach && shot === 6) cameraView = telescopeShot(cameraView, width, height, approach).camera;
    const { scale, x, y } = cameraView,
      d = ratio * scale;
    const w = width / scale,
      h = height / scale;
    c.setTransform(d, 0, 0, d, -x * d, -y * d);
    const fade = ease(changingBoat ? 0.34 : 0.12, 0.76, cut);
    actor.style.opacity = String(fade * (1 - ease(.16, .36, approach)));
    const night = state.night && !sea?.trip.arrival ? lights : undefined;
    if (sea) cameraView = sea.render(c, width, height, ratio, calm, night, time);
    else if (shot === 0) drawPier();
    else if (shot === 4 && !walking) {
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      nightfall(c, land, reflection, width, height, age, calm);
    } else if (!walking && shot < 4) {
      if (w > 1536 || h > 1024) {
        // Fade the edges into the HUD instead of stretching the illustration.
        c.fillStyle = shot === 3 ? "#281e26" : "#14273c";
        c.fillRect(x, y, w, h);
      }
      c.drawImage(land, 0, 0);
      if (night) projectAtNight(c, shot);
      if (h > 1024) {
        for (const edge of [0, 1024]) {
          if (edge === 0 ? y >= 0 : y + h <= 1024) continue;
          const end = edge === 0 ? 132 : 892;
          const g = c.createLinearGradient(0, edge, 0, end);
          g.addColorStop(0, shot === 3 ? "#281e26" : "#14273c");
          g.addColorStop(1, shot === 3 ? "#281e2600" : "#14273c00");
          c.fillStyle = g;
          c.fillRect(0, edge, 1536, end - edge);
        }
      }
      if (shot === 1) {
        const { fit, shift, feet } = departureLayout(cameraView, width, height);
        c.save();
        c.translate(shift, feet - 781 * fit);
        c.scale(fit, fit);
        // A quick answer holds the story clock, but the flipboard must finish.
        board(c, calm ? 3 : cut);
        c.restore();
        actorAt(shift + 307 * fit, feet, 1.21 * fit, -1);
      } else if (shot === 2) {
        studio(c, time);
        actorAt(
          width > height ? Math.min(595, x + w * (height <= 525 ? 0.44 : 0.46) - 106) : 595,
          826,
          1.21,
          1,
        );
      } else if (shot === 3) monitor(c, calm || state.paused ? 5 : sampleAge, sample);
    } else {
      oceanEdge(c, land, x, y, w, h, time);
      const dusk = ease(0, 1, nightMix);
      drawMap(c, land, skiff, time, walker.route.length ? [walker.pos, ...walker.route] : [], lights, dusk);
      if (walking && (shot === 1 || shot === 2)) {
        c.save();
        c.translate(805, 262);
        c.scale(0.32, 0.32);
        c.translate(-467, -423);
        board(c, shot === 1 ? Math.max(0, age - 1.65) : 2);
        c.restore();
      }
      actorAt(walker.pos[0], walker.pos[1], 0.39, walker.facing, walker.walking, walker.back);
      if (shot === 6) {
        for (let i = 0; i < stops.length; i++) {
          const place = stops[i];
          const [px, py] = places[place].pin;
          const [sx, sy] = screen(cameraView, [px, place === "beacon" ? py - 117 * dusk : py]);
          const pin = pins.children[i] as HTMLElement;
          pin.style.transform = `translate3d(${sx}px,${sy}px,0) translate(-50%,-100%)`;
          pin.style.visibility =
            sy < (sx > 175 && sx < width - 200 ? 49 : 107) || sy > height - 62 || sx < 48 || sx > width - 48
              ? "hidden"
              : "visible";
        }
        const site = walker.nearest();
        if (site !== near) {
          near = site;
          events.near(site);
        }
      }
    }
    if (cut < 0.82) {
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      const z = 1 + 0.105 * ease(0, 0.82, cut);
      // The dock and sailing views have different scales. Dip through
      // deep blue so the occupied and moored boats never overlap.
      c.globalAlpha = changingBoat ? Number(cut < 0.32) : 1 - ease(0, 0.82, cut);
      c.drawImage(
        prev,
        (1 - z) * canvas.width * 0.48,
        (1 - z) * canvas.height * 0.48,
        canvas.width * z,
        canvas.height * z,
      );
      if (changingBoat) {
        c.globalAlpha = ease(0, 0.32, cut) * (1 - ease(0.32, 0.82, cut));
        c.fillStyle = "#073456";
        c.fillRect(0, 0, canvas.width, canvas.height);
      }
      c.restore();
    }
    bar.style.transform = `scaleX(${sea?.trip.arrival ? clamp(sea.trip.clock / arrivalDuration) : progress(shot, age, walking)})`;
  }
  function loop(now: number) {
    if (disposed) return;
    frame = requestAnimationFrame(loop);
    if (waiting || document.hidden || blocked) {
      last = 0;
      return;
    }
    const dt = last ? clamp((now - last) / 1000, 0, 0.1) : 0;
    last = now;
    cut += dt;
    if (sea) {
      const v = sea.trip;
      if (v.paused && cut > 1) return;
      const key = (a: string, b: string) => Number(walker.keys.has(a) || walker.keys.has(b));
      const input: Point = [
        key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft") + walker.stick[0],
        key("KeyS", "ArrowDown") - key("KeyW", "ArrowUp") + walker.stick[1],
      ];
      const m = Math.max(1, Math.hypot(...input));
      const old = v.leg;
      sea.step(dt, [input[0] / m, input[1] / m], reduce.matches);
      if (v.leg !== old && (v.leg === "pod" || v.leg === "wreck")) walker.stop();
      if (v.leg === "ashore") {
        dock();
        return;
      }
      if (!v.paused && !reduce.matches) time += dt;
      if (!v.paused) playBowWash(v.speed / 27);
      publish();
      paint();
      return;
    }
    const { shot, paused, free } = state;
    if ((paused || (free && shot === 4 && reduce.matches)) && cut > 1) return;
    const follow = 1 - Math.exp(-dt * 4);
    panX += (mouseX - panX) * follow;
    panY += (mouseY - panY) * follow;
    if (!paused) {
      if (!reduce.matches) time += dt;
      if ((state.walking || !isDecision(shot)) && !inspecting && !state.complete) age += dt;
      if (shot === 3 && !state.walking) sampleAge += dt;
      if (state.walking && hasWalk(shot)) placeOnTrail(shot, age);
      if (shot === 6 || state.walking) {
        // Reverse a light change in place, without restarting the camera or walker.
        nightMix = reduce.matches ? Number(state.night) : clamp(nightMix + (state.night ? dt : -dt));
        const arrived = shot === 6 ? walker.tick(dt) : null;
        const smoothing = reduce.matches ? 1 : 1 - Math.exp(-dt * 8);
        for (const i of [0, 1]) followAt[i] += (walker.pos[i] - followAt[i]) * smoothing;
        if (walker.walking && Math.floor(walker.step / Math.PI) !== stride) {
          stride = Math.floor(walker.step / Math.PI);
          playStep(walker.pos[1] > 750 ? "wood" : "sand");
        }
        if (arrived) {
          events.arrive(arrived);
          playCue("discover");
        }
      }
      if (!free && !inspecting && shot !== 6) {
        const next = advance(state, age);
        if (next.shot !== shot || next.walking !== state.walking) {
          jump(next.shot, false, next.walking && !reduce.matches);
          return;
        }
        if (next !== state) update(next);
      }
      if (shot === 4 && !state.walking && !reduce.matches && age >= 4.45 && age - dt < 4.45) playCue("star");
    }
    paint();
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    ratio = Math.min(devicePixelRatio, 2, Math.sqrt(3400000 / (width * height)));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    if (!land) {
      if (!version) {
        if (window.location.hash === "#decisions") jump(1, false, false);
        else arrive();
      }
      return;
    }
    if (!sea && state.shot === 0 && !waiting) {
      const src = width / height < tallRatio ? portrait.src : stage;
      const id = ++version;
      load(src)
        .then(() => {
          if (!disposed && id === version) {
            land = images.get(src)!;
            paint();
          }
        })
        .catch(() => events.status("error"));
    }
    paint();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const abort = new AbortController(),
    options = { signal: abort.signal };
  const active = () => (sea || state.shot === 6) && !blocked && !waiting;
  const moveKeys = ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "KeyW", "KeyS", "KeyA", "KeyD"];
  window.addEventListener(
    "keydown",
    (e) => {
      if (!active() || e.ctrlKey || e.metaKey || e.altKey) return;
      if (sea?.trip.arrival) {
        if (e.code === "Escape" && !e.repeat) dock();
        return;
      }
      if (sea && e.code === "Escape" && !e.repeat) {
        if (sea.trip.helm === "home" || sea.trip.leg === "dock") dock();
        else helm("home");
        return;
      }
      if (moveKeys.includes(e.code)) {
        if (sea && (sea.trip.paused || e.repeat)) return;
        e.preventDefault();
        walker.keys.add(e.code);
      }
      if (!sea && e.code === "KeyE" && !e.repeat && near) events.arrive(near);
    },
    options,
  );
  window.addEventListener("keyup", (e) => walker.keys.delete(e.code), options);
  window.addEventListener(
    "blur",
    () => {
      walker.keys.clear();
      walker.stick = [0, 0];
    },
    options,
  );
  reduce.addEventListener(
    "change",
    () => {
      if (reduce.matches && state.walking) {
        jump(state.shot, false, false);
        return;
      }
      update({ ...state, paused: reduce.matches && state.shot !== 6 });
      paint();
    },
    options,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "mouse" && !reduce.matches) {
        mouseX = (e.offsetX * 2) / width - 1;
        mouseY = (e.offsetY * 2) / height - 1;
      }
    },
    options,
  );
  canvas.addEventListener(
    "pointerleave",
    () => {
      mouseX = mouseY = 0;
    },
    options,
  );
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (blocked || waiting || e.button !== 0) return;
      const [px, py] = world(cameraView, [e.offsetX, e.offsetY]);
      if (sea) {
        if (sea.trip.arrival) return;
        sea.trip.navigate([px, py]);
        publish();
      } else if (active()) {
        if (px >= 436 && px <= 580 && py >= 778 && py <= 931) {
          walker.go("pier");
          return;
        }
        const spot = stops.find((id) => {
          const [x, y] = places[id].pin;
          return Math.abs(x - px) < (id === "home" ? 134 : 76) && py > y - 64 && py < y + 152;
        });
        walker.go(spot ?? [px, py]);
      } else if (state.shot === 0 && !state.paused) {
        if (splash.length >= 8) splash.shift();
        splash.push({ x: px, y: py, at: time });
      }
    },
    options,
  );
  frame = requestAnimationFrame(loop);
  return {
    jump,
    scope(progress: number) {
      // Hold the island still once the sky covers it. Reverse the exact same shot on exit.
      const next = Math.min(progress, .56);
      if (approach !== next) {
        approach = next;
        paint();
      }
      return telescopeShot(lens(6, width, height, age, reduce.matches, followAt), width, height, progress);
    },
    toggleLight() {
      if (sea || blocked || waiting) return;
      update(toggleTimeOfDay(state));
    },
    skipWalk() {
      if (state.walking) jump(state.shot, false, false);
    },
    arrive,
    skipArrival() {
      if (!land || sea?.trip.arrival) jump(0, false);
    },
    embark,
    cancelEmbark() {
      if (waiting && !sea) {
        version++;
        waiting = false;
      }
    },
    helm,
    pauseSail,
    dock,
    navigate(id: Encounter) {
      walker.stop();
      sea?.trip.navigate(id);
      publish();
    },
    select(answer: Choice) {
      update(choose(state, answer));
      playCue("focus");
    },
    reveal() {
      update({ ...state, revealed: true });
    },
    toggle() {
      if (!state.walking && isDecision(state.shot)) return;
      if (inspecting) {
        age = Math.max(2.7, age);
        inspecting = false;
        update({ ...state, paused: false });
        return;
      }
      update({ ...state, paused: !state.paused });
    },
    trySample(i: number) {
      sample = i;
      sampleAge = 0;
      inspecting = true;
      if (state.paused) sampleAge = 5;
      paint();
      playCue("focus");
    },
    greet() {
      walker.back = false;
      wave = time - 0.48;
      playCue("discover");
      if (state.paused) {
        wave = time - 1.63;
        paint();
      }
    },
    block(value: boolean) {
      blocked = value;
      if (value) walker.stop();
    },
    go(id: Place) {
      walker.go(id);
    },
    stick(p: Point) {
      walker.stick = p;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      abort.abort();
      observer.disconnect();
    },
  };
}
