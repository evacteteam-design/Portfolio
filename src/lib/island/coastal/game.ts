import { crossing } from "./boarding";
import { helm } from "./helm";
import { ocean } from "./ocean";
import type { Mode } from "./voyage";
import * as T from "three";
import { Build, loadAtlas, type Atlas } from "./art";
import { loadTraveler } from "./traveler";
import { dragView, cutaway, project,east,elevation } from "./view";
import { cottage } from "./cottage";
import type { HouseSettings } from "./assistant";
import { grove } from "./grove";
import { landmarks } from "./landmarks";
import { landscape } from "./coast";
import {
  terraceHeight,
  clamp,
  ramp,
  distance,
  inside,
  floorAt,
  margin,
  places,
  route,
  walkStep,
  type Point,
  type Place,
} from "./trails";
import { glideAxis, shortestTurn, stickAmount } from "../game/movement";
import { playStep, playCue } from "../game/audio";

export type Events = {
  mode: (m: Mode) => void;
  transition: (state: string | null) => void;
  arrived: (p: Place | null) => void;
  guiding: (p: Place | null) => void;
  moved: () => void;
  message: (s: string) => void;
  failed: () => void;
};
// The retired 3D prototype has no assets in the public portfolio.
export type CoastArt = Record<keyof Atlas | "model" | "portrait", string>;
export async function openCoast(canvas: HTMLCanvasElement, signal: AbortSignal, art: CoastArt, events: Events) {
  const atlas = await loadAtlas(art);
  const { man, animate } = await loadTraveler(atlas, art.model);
  if (signal.aborted) {
    Object.values(atlas).forEach((t) => t.dispose());
    return;
  }
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
    alpha: false,
  });
  const world = new T.Scene(),
    camera = new T.OrthographicCamera(-10,10,8,-8,.01,250);
  const b = new Build(world, atlas);
  const sun = new T.DirectionalLight(0xffdfab, 2.72);
  let frame = 0;
  const dispose = () => {
    cancelAnimationFrame(frame);
    const materials = new Set<T.Material>(),
      geo = new Set<T.BufferGeometry>();
    world.traverse((o) => {
      if (o instanceof T.SkinnedMesh) o.skeleton.dispose();
      if (o instanceof T.InstancedMesh) o.dispose();
      if (o instanceof T.Mesh) {
        geo.add(o.geometry);
        for (const m of [o.material].flat()) materials.add(m);
      }
    });
    geo.forEach((g) => g.dispose());
    materials.forEach((m) => {
      for (const t of Object.values(m)) if (t instanceof T.Texture) t.dispose();
      m.dispose();
    });
    Object.values(atlas).forEach((t) => t.dispose());
    sun.shadow.dispose();
    renderer.dispose();
  };
  signal.addEventListener("abort", dispose, { once: true });
  renderer.debug.onShaderError = () => {
    events.failed();
  };
  const small = matchMedia("(pointer: coarse)").matches;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let quality = small ? 1.2 : 1.5;
  world.background = new T.Color("#add7f2");

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.position.set(-27, 34, 5);
  sun.target.position.set(-1, 0, -9);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1536 : 3072);
  Object.assign(sun.shadow.camera, { near: 0.5, far: 105, left: -33, right: 33, top: 32, bottom: -32 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.022;
  sun.shadow.bias = -0.00015;
  const skyLight = new T.HemisphereLight(0xfff9ed, 0xbabcd0, 1.33);
  world.add(skyLight, sun, sun.target);
  const boat = landmarks(b),
    dusk = landscape(b, boat),
    sea = helm(boat, calm, events.mode),
    oceanLife = ocean(world);
  events.mode(sea.mode);
  const cottageRoot = new T.Group();
  world.add(cottageRoot);
  cottageRoot.position.y = terraceHeight;
  const home = new Build(cottageRoot, atlas);
  const controls = cottage(home);
  b.blocks.push(...home.blocks);
  home.finish();
  b.motion.push(...home.motion);
  grove(b);
  b.finish();
  const showTraveler = cutaway(cottageRoot,world.children.filter(o=>o.name==="Tree"));
  const amberSun = new T.Color("#ff9f48"),
    clearSun = new T.Color("#ffdfab");
  const settings: HouseSettings = { mode: "day", lights: "auto" };
  let lamps=.66;
  world.add(man);
  const shade = new T.Mesh(
    new T.PlaneGeometry(1, 0.77).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 p;
   void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p; void main(){gl_FragColor=vec4(.04,.025,.014,.43*(1.-smoothstep(.08,.5,length(p-.5))));}`,
    }),
  );
  world.add(shade);
  const keys = new Set<string>();
  let portrait=false;
  let stick: Point = [0, 0],
    p: Point = [...places.pier],
    vx = 0,
    vz = 0,
    paused = true,
    initial = true;
  let guided: Place | null = null,
    waypoints: Point[] = [],
    near: Place | null = null;
  let yaw=east,targetYaw=east,pitch=elevation,targetPitch=elevation,
    zoom = 3.41,
    targetZoom = 3.41,
    portraitMix=0,
    camY = 0.54,
    shoreYaw = Math.PI,
    lastCrossing: number | undefined;
  let drag: number | null = null,
    pinch: number | null = null,
    spread = 0,
    pinchX = 0,
    pinchY = 0,
    lx = 0,
    ly = 0;
  const lastPos = () => [...p] as Point;
  const cancel = () => {
    if (guided) {
      guided = null;
      waypoints = [];
      events.guiding(null);
    }
  };
  function moved() {
    if (initial) {
      initial = false;
      events.moved();
    }
  }
  function navigate(place: Place) {
    if (sea.mode !== "walk") return;
    cancel();
    const path = route(p, place, b.blocks);
    if (path.length === 0) {
      events.message("Move onto open ground and try the route again.");
      return;
    }
    portrait = false;
    moved();
    guided = place;
    waypoints = path;

    targetPitch = elevation;targetYaw=east;
    events.guiding(place);
    playCue("travel");
  }
  const reset = () => {
    keys.clear();
    stick = [0, 0];
    drag = pinch = null;
    vx = 0;
    vz = 0;
  };
  const down = (e: KeyboardEvent) => {
    if (paused || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Escape") {
      cancel();
      return;
    }
    if (!/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)) return;
    e.preventDefault();
    cancel();
    keys.add(e.code);
  };
  const opts = { signal };
  window.addEventListener("keydown", down, opts);
  window.addEventListener("keyup", (e) => keys.delete(e.code), opts);
  window.addEventListener("blur", reset, opts);
  document.addEventListener("visibilitychange", reset, opts);
  canvas.addEventListener(
    "webglcontextlost",
    (e) => {
      e.preventDefault();
      events.failed();
    },
    opts,
  );
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (paused || e.button !== 0) return;
      if (drag !== null) {
        if (e.pointerType !== "touch" || pinch !== null) return;
        canvas.setPointerCapture(e.pointerId);
        pinch = e.pointerId;
        pinchX = e.clientX;
        pinchY = e.clientY;
        spread = Math.hypot(lx - pinchX, ly - pinchY);
        return;
      }
      canvas.setPointerCapture(e.pointerId);
      drag = e.pointerId;
      lx = e.clientX;
      ly = e.clientY;
    },
    opts,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (paused || (e.pointerId !== drag && e.pointerId !== pinch)) return;
      if (pinch !== null) {
        if (e.pointerId === pinch) {
          pinchX = e.clientX;
          pinchY = e.clientY;
        } else {
          lx = e.clientX;
          ly = e.clientY;
        }
        const next = Math.hypot(lx - pinchX, ly - pinchY);
        targetZoom = clamp(targetZoom + (spread - next) * 0.017, 1.8, 6.8);
        spread = next;
        return;
      }
      if(sea.mode!=="walk")sea.drag();
      [targetYaw,targetPitch]=dragView(targetYaw,targetPitch,e.clientX-lx,e.clientY-ly,e.pointerType==="touch");
      lx=e.clientX;
      ly = e.clientY;
      moved();
    },
    opts,
  );
  canvas.addEventListener(
    "lostpointercapture",
    (e) => {
      if (e.pointerId === drag) {
        drag = pinch;
        lx = pinchX;
        ly = pinchY;
      }
      if (e.pointerId === pinch || pinch === drag) pinch = null;
    },
    opts,
  );
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (paused) return;
      e.preventDefault();
      const delta = e.deltaY * (e.ctrlKey ? 7 : e.deltaMode === 1 ? 16 : 1);
      moved();
      targetZoom = clamp(targetZoom + clamp(delta, -160, 160) * 0.006, 1.8, 6.8);
    },
    { passive: false, signal },
  );
  let aspect = 1,
    w = 0,
    h = 0,
    ratio = 1;
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    aspect = w / h;
    ratio = Math.min(devicePixelRatio, quality, Math.sqrt(2600000 / (w * h)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    if(preview)cover();
  }
  // The title screen shows the playable cottage itself.
  let preview=true;
  function cover(){
    const focus=new T.Vector3(10.43,terraceHeight+1.69,-16.97);
    project(camera,focus,.54,.59,aspect,Math.max(17.8,17.72/aspect));
    for(const update of b.motion) update(1.37);
    controls(lamps,p,0);
    showTraveler(camera,focus,false);
    renderer.render(world,camera);
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  signal.addEventListener("abort", () => observer.disconnect(), { once: true });
  man.rotation.y = Math.PI;
  let transition: string | null = null;
  let time = 0,
    prev = performance.now(),
    sample = 0,
    elapsed = 0,
    stuck = 0;
  function tick(now: number) {
    if (signal.aborted) return;
    frame = requestAnimationFrame(tick);
    const delta = (now - prev) / 1000;
    prev = now;
    if (document.hidden || paused) return;
    const dt = clamp(delta, 0, 0.085);
    time += dt;
    if (time > 2 && delta < 0.18) {
      elapsed += delta;
      sample++;
      if (sample >= 90) {
        if (sample / elapsed < 37 && ratio > 0.8) {
          quality = ratio * 0.82;
          resize();
        }
        sample = 0;
        elapsed = 0;
      }
    }
    const forward =
      Number(keys.has("KeyW") || keys.has("ArrowUp")) -
      Number(keys.has("KeyS") || keys.has("ArrowDown")) -
      stick[1];
    const right =
      Number(keys.has("KeyD") || keys.has("ArrowRight")) -
      Number(keys.has("KeyA") || keys.has("ArrowLeft")) +
      stick[0];
    const sailing = sea.tick(time, dt, forward, right, aspect);
    if (transition !== sea.transition) {
      transition = sea.transition;
      events.transition(transition);
    }
    if(sailing.aboard&&!sailing.boarding)p=places.pier;
    if (!sailing.aboard && lastCrossing !== undefined) {
      man.rotation.set(0, Math.PI, 0);
      lastCrossing = undefined;
    }
    const m = Math.max(1, Math.hypot(forward, right));
    let ux = (right * Math.cos(yaw) + forward * Math.sin(yaw)) / m,
      uz = (right * Math.sin(yaw) - forward * Math.cos(yaw)) / m;
    if (sailing.aboard) {
      ux = uz = vx = vz = 0;
    }
    let speed = keys.has("ShiftLeft") || keys.has("ShiftRight") ? 4.56 : Math.hypot(...stick) > 0.01 ? 3.49 : 2.06;
    if (guided) {
      while (waypoints.length > 1 && distance(p, waypoints[0]) < 0.32) waypoints.shift();
      const q = waypoints[0],
        last = places[guided],
        d = distance(p, q);
      if (waypoints.length === 1 && distance(p, last) < 0.22) {
        cancel();
        ux = 0;
        uz = 0;
        playCue("discover");
      } else {
        ux = (q[0] - p[0]) / Math.max(0.01, d);
        uz = (q[1] - p[1]) / Math.max(0.01, d);
        speed = waypoints.length > 3 ? 3.15 : Math.min(3.15, 1.6 * distance(p, last) + 0.44);
      }
    }
    const a = glideAxis(vx, ux * speed, dt, 13),
      c = glideAxis(vz, uz * speed, dt, 13);
    vx = a.velocity;
    vz = c.velocity;
    const start = p;
    function step(dx: number, dz: number) {
      const next = walkStep(p, dx, dz, b.blocks);
      if (!next) return false;
      p=next;
      return true;
    }
    if (!step(a.distance, c.distance)) {
      if (!step(a.distance, 0)) vx = 0;
      if (!step(0, c.distance)) vz = 0;
    }
    const travel = distance(p, start),
      y = floorAt(...p);
    if (guided && travel < dt * 0.18) {
      stuck += dt;
      if (stuck > 0.62) {
        cancel();
        events.message("The path is blocked. Step clear and choose the route again.");
      }
    } else stuck = 0;
    if (travel > 0.0001) {
      moved();
      man.rotation.y +=
        shortestTurn(Math.atan2(p[0] - start[0], p[1] - start[1]) - man.rotation.y) * (1 - Math.exp(-18 * dt));
    }
    let sit = 0,
      stride = travel;
    man.position.set(p[0], y, p[1]);
    shade.position.set(p[0], y + 0.026, p[1]);
    shade.visible = !sailing.aboard;
    if (sailing.aboard) {
      const pose = crossing(boat, p, sailing.land, !!sailing.boarding, sailing.boarding ? shoreYaw : Math.PI);
      man.position.copy(pose.foot);
      man.quaternion.copy(pose.rotation);
      sit = pose.sit;
      stride = Math.abs((lastCrossing ?? pose.distance) - pose.distance);
      lastCrossing = pose.distance;
    }
    if (animate(time, stride, dt, initial && !sailing.aboard && !calm, sit))
      playStep(p[1] > 5 ? "wood" : y < 0.7 || margin(...p) < 0 ? "sand" : "grass");
    oceanLife(time, sailing.aboard ? boat.position : man.position, sea.clock);
    const indoor = inside(...p);
    const active:Place|null=sailing.aboard?null:distance(p,places.pier)<2.55?"pier":
      distance(p,places.lighthouse)<3?"lighthouse":indoor?
      distance(p,places.scope)<1.51?"scope": distance(p,places.desk)<1.9?"desk":distance(p,places.books)<1.74?"books":"cottage":
      distance(p,places.cottage)<2.88?"cottage":null;
    if (active !== near) {
      near = active;
      events.arrived(near);
    }
    const smooth = calm ? 1 : 1 - Math.exp(-dt * 2.22);
    const night=settings.mode==="sunset";
    dusk.value+=(Number(night)-dusk.value)*smooth;
    const autoLight=indoor||night?1:.51;
    lamps+=((settings.lights==="auto"?autoLight:Number(settings.lights==="on"))-lamps)*smooth;
    controls(lamps,p,dt);
    sun.color.copy(clearSun).lerp(amberSun, dusk.value);
    sun.intensity = 2.72 - 1.835 * dusk.value;
    sun.position.y = 34 - 25 * dusk.value;
    skyLight.intensity = 1.33 - 0.66 * dusk.value;
    for (const update of b.motion) update(calm ? time * 0.26 : time);
    const ease = 1 - Math.exp(-dt * 17);
    yaw += shortestTurn(targetYaw - yaw) * ease;
    pitch += (targetPitch - pitch) * ease;
    zoom += (targetZoom - zoom) * ease;
    camY += (y - camY) * (1 - Math.exp(-dt * 11));
    portraitMix=T.MathUtils.damp(portraitMix,Number(portrait),6,dt);
    const travelMix=sailing.aboard?1-ramp(0,1,sailing.land):0;
    const focus=new T.Vector3(p[0],camY+1.08,p[1]).lerp(sea.aim,travelMix);
    const walkSpan=13.4-portraitMix*7.5;
    const span=T.MathUtils.lerp(walkSpan,sea.frame.span,travelMix)*zoom/3.41;
    project(camera,focus,yaw,pitch,aspect,span*Math.max(1,.78/aspect));
    showTraveler(camera,man.position,!sailing.aboard);
    renderer.render(world,camera);
  }
  tick(performance.now());
  return {
    position: lastPos,
    sail: (to: "sail" | "cruise" | "return") => {
      if (sea.mode === "walk") {
        if (distance(p, places.pier) > 2.55) return;
        shoreYaw = man.rotation.y;
      }
      cancel();
      reset();
      portrait = false;
      moved();
      if (!sea.start(to)) events.message("Steer toward open water to rejoin the route.");
    },
    skip: () => {
      sea.finish();
      p = [...places.pier];
      man.rotation.set(0, Math.PI, 0);
      reset();
    },

    navigate,
    cancel,
    configure: (next: HouseSettings) => Object.assign(settings, next),
    pause: (value: boolean) => {
      if(!value)preview=false;
      paused = value;
      reset();
    },
    steer: (x: number, z: number) => {
      const m = Math.hypot(x, z);
      if (m > 0.12) cancel();
      const f = stickAmount(m) / Math.max(0.01, m);
      stick = [x * f, z * f];
    },
    portrait: () => {
      moved();
      portrait = true;
      cancel();
      targetYaw = Math.PI-man.rotation.y + Math.PI-.26;

      targetPitch = .45;
    },
    follow: () => {
      portrait = false;
      targetYaw=east;

      targetPitch=elevation;
    },
  };
}
export type CoastGame = NonNullable<Awaited<ReturnType<typeof openCoast>>>;
