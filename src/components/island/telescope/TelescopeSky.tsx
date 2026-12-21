"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { ScopeTimeline } from "@/lib/island/skills/eyepiece";
import { ArrowLeft, Check, ChevronDown, Compass, Minus, Plus } from "lucide-react";
import { playCue } from "@/lib/island/game/audio";
import { PIP_ATLAS, zodiacImage } from "@/lib/island/assets";
import { GROUP_COUNT, SKILL_COUNT, SKILL_GROUPS } from "@/lib/island/skills/skills";
import {
  BLACK_HOLE, CREATURES, GROUP_POSITIONS, GROUP_SIZE, RINGED_PLANET, SKILL_STARS, START_VIEW, SUN, WORLD, ZOOM,
  atlasFlight, chartRadius, clampView, constellationLinks, easeView, eyepieceView, fitTarget, layerView, lensRadius,
  throughGlass, toScreen, zoomAt, type Offset, type View,
} from "@/lib/island/skills/sky";
import { SkillCard, SkillList } from "./SkillPanels";
import { drawSpaceBodies } from "./sky-bodies";
import { prepareSky } from "./sky-shader";
import { createSkySparks, paintOuterStars } from "./sky-sparks";
import { animatedZodiac } from "./zodiac-motion";
import styles from "./telescope.module.css";

export type SkyTimeline = ScopeTimeline & { center?: Offset };
type Props = {
  backLabel?: string;
  found: readonly string[];
  onFound: (id: string) => void;
  reducedMotion: boolean;
  onClose: () => void;
  active: boolean;
  timeline: RefObject<SkyTimeline>;
};

function reveal(t: number, from: number, to: number) {
  const f = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return f * f * (3 - 2 * f);
}
type SkillStar = (typeof SKILL_STARS)[number];
const chartRegions = SKILL_GROUPS.map((group, i) => ({
  ...group, number: String(i + 1).padStart(2, "0"), centre: GROUP_POSITIONS[group.id],
  tint: ["#90decf", "#c5a9ed", "#9ac9ff", "#f1b3c9", "#edd399", "#b8dbaa"][i],
  stars: SKILL_STARS.filter(star => star.group === group),
})).map(region => ({ ...region, links: constellationLinks(region.stars) }));

function traceSkills(ctx: CanvasRenderingContext2D, v: View, w: number, h: number, region: typeof chartRegions[number], reveal: number) {
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = region.tint;
  ctx.lineCap = "round";
  ctx.lineWidth = 1.05;
  for (const [i, edge] of region.links.entries()) {
    const f = Math.min(1, reveal * (region.links.length + 1) - i);
    if (f <= 0) break;
    const a = toScreen(v,w,h,edge.from.x,edge.from.y), b = toScreen(v,w,h,edge.to.x,edge.to.y);
    const x = a.x + (b.x-a.x) * f, y = a.y + (b.y-a.y) * f;
    ctx.beginPath();
    ctx.moveTo(a.x,a.y);
    ctx.lineTo(x,y);
    ctx.globalAlpha = .54;
    ctx.stroke();
    if (f < 1) {
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(x,y,2.5,0,Math.PI*2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export default function TelescopeSky({ backLabel = "Back to cottage", found, onFound, reducedMotion, onClose, active, timeline }: Props) {
  const [unavailable, setUnavailable] = useState(false);
  const [selected, setSelected] = useState<SkillStar | null>(null);
  const [aimedRegion, setAimedRegion] = useState<string | null>(null);
  const [zodiacMode, setZodiacMode] = useState(false);
  const [chartOpen, setChartOpen] = useState(() => !window.matchMedia("(max-width: 600px), (max-height: 480px)").matches);
  const dialog = useRef<HTMLDialogElement>(null), stage = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLCanvasElement>(null), objects = useRef<HTMLCanvasElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const outerStars = useRef<HTMLCanvasElement>(null);
  const field = useRef<SVGCircleElement>(null);
  const magnification = useRef<HTMLSpanElement>(null);
  const zoomIn = useRef<HTMLButtonElement>(null), zoomOut = useRef<HTMLButtonElement>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const view = useRef<View>({ ...START_VIEW }), goal = useRef<View | null>(null);
  const targetGroup = useRef<string | null>(chartRegions[0].id);
  const flight = useRef({ start: START_VIEW, elapsed: 0, duration: 1 });
  const lastTarget = useRef({ skills: chartRegions[0].id, zodiac: "aries" });
  const wheelZoom = useRef(false);
  const dirty = useRef(true), dragged = useRef(false), reading = useRef(false);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const opener = useRef<HTMLButtonElement | null>(null);
  useLayoutEffect(() => {
    reading.current = !!selected;
    if (selected) opener.current = buttons.current.get(selected.key) ?? null;
    else if (opener.current) {
      opener.current.focus({ preventScroll: true });
      opener.current = null;
    }
  }, [selected]);
  useLayoutEffect(() => {
    // During the opening shot the header is inert, so the native focus
    // placement runs before the return control becomes available.
    if (active && dialog.current && dialog.current === document.activeElement) {
      dialog.current.querySelector<HTMLButtonElement>("header button")?.focus({ preventScroll: true });
    }
  }, [active]);
  useLayoutEffect(() => {
    // If WebGL is unavailable, reveal the accessible skills list instead.
    if (unavailable) {
      timeline.current.ready = true;
      // The previous frame may have stopped halfway through the crossfade.
      for (const name of ["--universe", "--darkness", "--controls", "--markings"]) {
        dialog.current?.style.removeProperty(name);
      }
    }
  }, [unavailable, timeline]);

  const zoomBy = useCallback((factor: number) => {
    targetGroup.current = null;
    wheelZoom.current = false;
    const v = goal.current ?? view.current;
    const next = clampView({ ...v, zoom: v.zoom * factor });
    if (reducedMotion) view.current = next;
    else goal.current = next;
    dirty.current = true;
  }, [reducedMotion]);
  const aim = (id: string) => {
    const el = stage.current;
    if (!el) return;
    playCue("focus");
    wheelZoom.current = false;
    targetGroup.current = id;
    const target = fitTarget(id, el.clientWidth, el.clientHeight);
    const start = view.current;
    const distance = Math.hypot(target.x - start.x, target.y - start.y);
    flight.current = { start, elapsed: 0, duration: .48 + Math.min(1.06, distance / 3300) };
    if (CREATURES.some(c => c.name === id)) lastTarget.current.zodiac = id;
    else lastTarget.current.skills = id;
    if (reducedMotion) { goal.current = null; view.current = target; }
    else goal.current = target;
    dirty.current = true;
  };
  const switchAtlas = (zodiac: boolean) => {
    if (zodiacMode === zodiac) return;
    setZodiacMode(zodiac);
    aim(zodiac ? lastTarget.current.zodiac : lastTarget.current.skills);
  };
  const inspect = (star: SkillStar) => {
    if (!found.includes(star.group.id)) onFound(star.group.id);
    playCue("star");
    setSelected(star);
  };

  useEffect(() => {
    if (unavailable) return;
    const el = stage.current!, glEl = sky.current!, overlay = objects.current!;
    const gl = glEl.getContext("webgl2", { alpha: false, antialias: false }), ctx = overlay.getContext("2d");
    const fail = (error: unknown) => {
      console.error("Telescope view unavailable:", error);
      setUnavailable(true);
    };
    if (!gl || !ctx) { fail("Canvas rendering is not supported."); return; }
    let scene: ReturnType<typeof prepareSky>;
    try { scene = prepareSky(gl, () => { dirty.current = true; }); } catch (error) { fail(error); return; }
    const u = scene.uniforms;
    // Decorative art is independent of the renderer. A failed download must
    // never remove the skill stars or make the visitor restart the telescope.
    const retries = new Set<number>();
    function artwork(url: string) {
      const image = new Image();
      image.onload = () => { dirty.current = true; };
      image.onerror = () => {
        dirty.current = true;
        const timer = window.setTimeout(() => {
          retries.delete(timer);
          image.onerror = () => { dirty.current = true; };
          image.src = url;
        }, 500);
        retries.add(timer);
      };
      image.src = url;
      return image;
    }
    const atlas = artwork(PIP_ATLAS);
    const creatures = new Map<string, HTMLImageElement>();
    const animators = new Map<string, ReturnType<typeof animatedZodiac>>();
    const drawSparks = createSkySparks();
    let w = 1, h = 1, dpr = 1;
    const resize = () => {
      w = Math.max(1, el.clientWidth); h = Math.max(1, el.clientHeight);
      if (outerStars.current) paintOuterStars(outerStars.current);
      if (targetGroup.current) {
        const resized = fitTarget(targetGroup.current, w, h);
        if (goal.current) goal.current = resized;
        else view.current = resized;
      }
      el.style.setProperty("--lens", `${Math.min(w,h)}px`);
      dpr = Math.min(window.devicePixelRatio || 1, 1.65, Math.sqrt(2_000_000 / (w * h)));
      glEl.width = overlay.width = Math.round(w * dpr); glEl.height = overlay.height = Math.round(h * dpr);
      gl.viewport(0, 0, glEl.width, glEl.height);
      const size = Math.min(glEl.width, glEl.height);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(Math.floor((glEl.width-size)/2), Math.floor((glEl.height-size)/2), size, size);
      dirty.current = true;
    };
    const observer = new ResizeObserver(resize); observer.observe(el); resize();
    const root = dialog.current!;
    let previousProgress = -1;
    const compose = (progress: number) => {
      if (progress === 1 && previousProgress === 1) return;
      previousProgress = progress;
      const center = timeline.current.center;
      const settle = reveal(progress, .66, .99);
      // offsetLeft/Top are in the untransformed dialog. Measuring the scaled
      // canvas here would feed the previous frame back into the camera move.
      const dx = (center?.x ?? root.clientWidth / 2) - (el.offsetLeft + w / 2);
      const dy = (center?.y ?? root.clientHeight / 2) - (el.offsetTop + h / 2);
      const scale = timeline.current.diameter / Math.min(w, h);
      el.style.transform = progress === 1 ? "" :
        `translate3d(${dx * (1 - settle)}px,${dy * (1 - settle)}px,0) scale(${scale * (1 - settle) + settle})`;
      root.style.setProperty("--universe", String(center ? reveal(progress, .12, .34) : reveal(progress, .435, .64)));
      root.style.setProperty("--darkness", String(center ? reveal(progress, .22, .56) : reveal(progress, .51, .755)));
      root.style.setProperty("--markings", String(reveal(progress, .76, .955)));
      root.style.setProperty("--controls", String(reveal(progress, .81, 1)));
    };
    const pointers = new Map<number, { x: number; y: number }>(), keys = new Set<string>();
    const eye = { x: 0, y: 0 }, eyeGoal = { x: 0, y: 0 };
    const centreEye = () => { eyeGoal.x = eyeGoal.y = 0; };
    const restEye = () => { eyeGoal.x = eye.x; eyeGoal.y = eye.y; };
    const hover = (e: PointerEvent) => {
      if (reducedMotion || e.pointerType !== "mouse" || e.buttons || pointers.size || reading.current || timeline.current.progress < 1) return;
      if (e.target instanceof Element && e.target.closest("button")) { restEye(); return; }
      const box = el.getBoundingClientRect(), radius = lensRadius(w, h);
      const dx = e.clientX - box.left - w / 2, dy = e.clientY - box.top - h / 2;
      const travel = Math.min(9, radius * .031), scale = travel / Math.max(1, radius, Math.hypot(dx, dy));
      eyeGoal.x = dx * scale; eyeGoal.y = dy * scale;
    };
    // Measure drag velocity in CSS pixels per second. Touch, mouse and pen
    // all coast by the same amount, independent of input polling frequency.
    const coast = { x: 0, y: 0, stamp: 0 };
    const stop = () => { coast.x = coast.y = 0; };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      stop();
      coast.stamp = e.timeStamp;
      wheelZoom.current = false;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      restEye();
      dragged.current = pointers.size > 1; goal.current = null;
      el.dataset.grabbing = "true";
    };
    const move = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      // Measure from the original press until the tap threshold is crossed.
      if (!dragged.current && Math.hypot(dx, dy) <= 5) return;
      dragged.current = true;
      targetGroup.current = null;
      const v = view.current;
      if (pointers.size === 1) {
        const elapsed = Math.max(5, e.timeStamp - coast.stamp);
        const a = 1 - Math.exp(-elapsed / 42);
        coast.x += (Math.max(-1200, Math.min(1200, -dx * 1000 / elapsed)) - coast.x) * a;
        coast.y += (Math.max(-1200, Math.min(1200, -dy * 1000 / elapsed)) - coast.y) * a;
        coast.stamp = e.timeStamp;
        view.current = clampView({ ...v, x: v.x - dx / v.zoom, y: v.y - dy / v.zoom });
      }
      else if (pointers.size === 2) {
        const other = [...pointers.entries()].find(([id]) => id !== e.pointerId)![1];
        const before = Math.hypot(prev.x - other.x, prev.y - other.y), after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
        const box = el.getBoundingClientRect();
        if (before && after) view.current = zoomAt(v, after / before, (e.clientX + other.x) / 2 - box.left + eye.x, (e.clientY + other.y) / 2 - box.top + eye.y, w, h);
      }
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); dirty.current = true;
    };
    const up = (e: PointerEvent) => {
      if (!pointers.delete(e.pointerId) || pointers.size) return;
      if (e.timeStamp - coast.stamp > 65 || e.type === "pointercancel" || reducedMotion) stop();
      delete el.dataset.grabbing;
      if (!(e.target instanceof Node && el.contains(e.target))) centreEye();
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      stop();
      const base = wheelZoom.current && goal.current ? goal.current : view.current;
      targetGroup.current = null;
      wheelZoom.current = true;
      const box = el.getBoundingClientRect();
      const units = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? h : 1;
      restEye();
      const next = zoomAt(base, Math.exp(-e.deltaY * units * .0016), e.clientX - box.left + eye.x, e.clientY - box.top + eye.y, w, h);
      if (reducedMotion) view.current = next;
      else goal.current = next;
      dirty.current = true;
    };
    const keydown = (e: KeyboardEvent) => {
      if (timeline.current.progress < 1 || reading.current || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) { keys.add(e.key); goal.current = null; targetGroup.current = null; }
      else if (e.key === "+" || e.key === "=") zoomBy(1.25);
      else if (e.key === "-") zoomBy(.8);
      else return;
      e.preventDefault();
    };
    const keyup = (e: KeyboardEvent) => { keys.delete(e.key); };
    const blur = () => { stop(); keys.clear(); pointers.clear(); centreEye(); delete el.dataset.grabbing; };
    const leave = () => { if (!pointers.size) centreEye(); };
    root.addEventListener("pointermove", hover); root.addEventListener("pointerleave", leave);
    el.addEventListener("focusin", restEye);
    const lost = () => fail("The graphics context was lost.");
    glEl.addEventListener("webglcontextlost", lost);
    el.addEventListener("pointerdown", down); el.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    window.addEventListener("keydown", keydown); window.addEventListener("keyup", keyup); window.addEventListener("blur", blur);

    let traceStarted = 0;
    const textureDeadline = performance.now() + 2300;
    let frame = 0, time = 0, last = 0, nextFrame = 0, lastRegion: string | null | undefined;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (document.hidden || reading.current) { stop(); keys.clear(); last = now; nextFrame = now; return; }
      // Keep the glass registered with the camera even on high refresh rate
      // displays. Only the expensive sky render is limited to 60 fps.
      const progress = timeline.current.progress;
      compose(progress);
      if (now < nextFrame) return;
      nextFrame = Math.max(nextFrame + 1000 / 60, now);
      const dt = last ? Math.max(0, Math.min(.05, (now - last) / 1000)) : 0;
      last = now;
      if (progress < 1) {
        keys.clear();
        stop();
        if (now >= textureDeadline) timeline.current.ready = true;
        if (!dirty.current && progress < (timeline.current.center ? .12 : .425)) return;
      }
      if (reducedMotion && !dirty.current && !keys.size && !goal.current) return;
      if (!reducedMotion) time += dt;
      let v = view.current;
      const dest = goal.current;
      if (dest) {
        stop();
        if (targetGroup.current) {
          const trip = flight.current;
          trip.elapsed += dt;
          v = atlasFlight(trip.start, dest, trip.elapsed / trip.duration);
          if (trip.elapsed >= trip.duration) goal.current = null;
        } else {
          const k = 1 - Math.exp(-dt * (wheelZoom.current ? 18 : 12));
          if (Math.hypot(dest.x - v.x, dest.y - v.y) < 1 && Math.abs(v.zoom - dest.zoom) < .002) {
            v = dest;
            goal.current = null;
          } else v = easeView(v, dest, k);
        }
      }
      if (!pointers.size && !dest && (keys.size || Math.abs(coast.x) + Math.abs(coast.y) > .6)) {
        const dx = +keys.has("ArrowRight") - +keys.has("ArrowLeft");
        const dy = +keys.has("ArrowDown") - +keys.has("ArrowUp");
        const rate = 480 / Math.max(1, Math.hypot(dx, dy));
        const ease = reducedMotion ? 1 : 1 - Math.exp(-dt * (keys.size ? 16 : 12));
        coast.x += (dx * rate - coast.x) * ease;
        coast.y += (dy * rate - coast.y) * ease;
        v = clampView({ ...v, x: v.x + coast.x * dt / v.zoom, y: v.y + coast.y * dt / v.zoom });
      }
      view.current = v;
      if (!reducedMotion) {
        if ((dest && !wheelZoom.current) || keys.size) centreEye();
        const ease = 1 - Math.exp(-dt * 10);
        eye.x += (eyeGoal.x - eye.x) * ease; eye.y += (eyeGoal.y - eye.y) * ease;
        v = eyepieceView(v, eye.x, eye.y);
      }
      if (progress < 1 && !reducedMotion) {
        v = throughGlass(v, progress, targetGroup.current === chartRegions[0].id && !dest);
      }
      const radius = lensRadius(w, h);
      // Motion is in CSS pixels, independent of pixel ratio and zoom.
      // Small, slow changes in viewpoint keep the field alive on touchscreens.
      const drift = reducedMotion ? 0 : Math.min(15, radius * .055);
      const offset = {
        x: eye.x * 4.6 + drift * Math.sin(time * .29),
        y: eye.y * 4.6 + drift * .72 * Math.sin(time * .41),
      };
      if (backdrop.current && !reducedMotion) {
        const x = (-v.x * .011 + offset.x * .48).toFixed(2);
        const y = (-v.y * .011 + offset.y * .48).toFixed(2);
        const transform = `translate3d(${x}px,${y}px,0) scale(${(1.02 + .065 * v.zoom).toFixed(4)})`;
        if (backdrop.current.style.transform !== transform) backdrop.current.style.transform = transform;
        if (outerStars.current) {
          const sx = (-v.x * .023 - offset.x * .8).toFixed(2);
          const sy = (-v.y * .023 - offset.y * .8).toFixed(2);
          outerStars.current.style.transform = `translate3d(${sx}px,${sy}px,0) scale(${(1 + v.zoom * .11).toFixed(4)})`;
        }
      }
      const ex = offset.x / v.zoom, ey = offset.y / v.zoom;
      gl.uniform2f(u.R, glEl.width, glEl.height);
      gl.uniform2f(u.C, v.x + ex, v.y + ey);
      gl.uniform2f(u.EYE, ex, ey);
      gl.uniform2f(u.BH, BLACK_HOLE.x, BLACK_HOLE.y); gl.uniform1f(u.BR, BLACK_HOLE.r * BLACK_HOLE.depth); gl.uniform2f(u.SUN, SUN.x, SUN.y);
      gl.uniform1f(u.ZB, v.zoom * dpr); gl.uniform1f(u.T, time); gl.uniform1f(u.Q, w < 700 ? 1 : 2);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      const region = chartRegions.find(({ centre }) => Math.hypot(v.x - centre.x, v.y - centre.y) < GROUP_SIZE * .78);
      const sign = CREATURES.find(c => Math.hypot(v.x - c.x, v.y - c.y) < c.width * .52);
      // Don't flash intermediate titles when the lens crosses another sign.
      const currentRegion = (goal.current && targetGroup.current) || region?.id || sign?.name || null;
      if (currentRegion !== lastRegion) {
        lastRegion = currentRegion;
        traceStarted = time + (goal.current && targetGroup.current ? flight.current.duration * .64 : 0);
        setAimedRegion(currentRegion);
      }
      for (const [i, creature] of CREATURES.entries()) {
        const { depth } = creature;
        const p = toScreen(layerView(v, depth, offset), w, h, creature.x, creature.y, depth), size = creature.width * v.zoom * .78;
        if (Math.hypot(p.x - w / 2, p.y - h / 2) > radius + size) continue;
        let image = creatures.get(creature.name);
        if (!image) {
          image = artwork(zodiacImage(creature.name));
          creatures.set(creature.name, image);
        }
        if (!image.naturalWidth) {
          if (image.complete && currentRegion === creature.name) {
            ctx.save();
            ctx.font = `${Math.min(100, size * .3)}px "Segoe UI Symbol", serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillStyle = "#fff3d8";
            ctx.fillText(creature.glyph, p.x, p.y);
            ctx.restore();
          }
          continue;
        }
        const distance = Math.hypot(v.x - creature.x, v.y - creature.y) / creature.width;
        const focus = Math.max(0, 1 - distance * 1.6);
        if (focus > 0) {
          const halo = ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,size*.62);
          halo.addColorStop(0, "#448ebf");
          halo.addColorStop(.56, "#31729694");
          halo.addColorStop(1, "#04112a00");
          ctx.globalAlpha = focus * .87;
          ctx.fillStyle = halo;
          ctx.fillRect(p.x-size*.62,p.y-size*.62,size*1.24,size*1.24);
        }
        ctx.globalAlpha = .32 + .68 * Math.min(1, focus * 1.7);
        if (reducedMotion || (dest && focus < .2) || size < 105) {
          const height = size * image.naturalHeight / image.naturalWidth;
          ctx.drawImage(image, p.x - size / 2, p.y - height / 2, size, height);
        } else {
          let animate = animators.get(creature.name);
          if (!animate) { animate = animatedZodiac(image, creature.name, i / CREATURES.length); animators.set(creature.name, animate); }
          animate(ctx, p.x, p.y, size, time + i * 1.9);
        }
      }
      ctx.globalAlpha = 1;
      if (atlas.naturalWidth) drawSpaceBodies(ctx, atlas, w, h, v, time, offset);
      drawSparks(ctx, v, w, h, time, reducedMotion, offset);
      if (region && region.id === currentRegion) {
        const ink = reducedMotion ? 1 : Math.min(reveal(progress, .755, .995), (time - traceStarted) / .87);
        traceSkills(ctx, v, w, h, region, ink);
      }
      for (const star of SKILL_STARS) {
        const button = buttons.current.get(star.key);
        if (!button) continue;
        const p = toScreen(v, w, h, star.x, star.y);
        const hidden = Math.hypot(p.x - w / 2, p.y - h / 2) > radius - 14;
        if (button.hidden !== hidden) button.hidden = hidden;
        if (!hidden) {
          const position = `translate(${(p.x - 16).toFixed(2)}px,${(p.y - 16).toFixed(2)}px)`;
          if (button.style.transform !== position) button.style.transform = position;
        }
      }
      field.current?.setAttribute("cx", String(v.x)); field.current?.setAttribute("cy", String(v.y));
      field.current?.setAttribute("r", String(chartRadius(v, w, h)));
      const zoomLabel = `${Math.round(v.zoom * 100)}%`;
      if (magnification.current && magnification.current.textContent !== zoomLabel) magnification.current.textContent = zoomLabel;
      if (zoomIn.current) zoomIn.current.disabled = v.zoom >= ZOOM.max;
      if (zoomOut.current) zoomOut.current.disabled = v.zoom <= ZOOM.min;
      dirty.current = false;
      // Give both textures time to arrive. A slow connection can still
      // open on the procedural stars while the artwork finishes downloading.
      if ((scene.fieldLoaded && atlas.complete) || now >= textureDeadline) timeline.current.ready = true;
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame); observer.disconnect(); scene.dispose();
      retries.forEach(timer => window.clearTimeout(timer));
      for (const image of [atlas, ...creatures.values()]) image.onload = image.onerror = null;
      glEl.removeEventListener("webglcontextlost", lost); el.removeEventListener("pointerdown", down); el.removeEventListener("wheel", wheel);
      root.removeEventListener("pointermove", hover); root.removeEventListener("pointerleave", leave); el.removeEventListener("focusin", restEye);
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
      window.removeEventListener("keydown", keydown); window.removeEventListener("keyup", keyup); window.removeEventListener("blur", blur);
    };
  }, [unavailable, reducedMotion, zoomBy, timeline]);

  const viewedSkill = chartRegions.find(r => r.id === aimedRegion);
  const viewedSign = CREATURES.find(c => c.name === aimedRegion);
  const targets = zodiacMode ? CREATURES.map(c => ({
    id: c.name, name: c.title, number: c.glyph, centre: c, tint: "#ead3a7",
  })) : chartRegions;
  return <dialog ref={dialog} className={styles.root} data-active={active} data-calm={reducedMotion} data-mode={unavailable ? "list" : "sky"} aria-labelledby="sky-title"
    onCancel={e => { if (e.target === e.currentTarget) { e.preventDefault(); onClose(); } }}>
    <div className={styles.skyFrame} aria-hidden="true">
      <div ref={backdrop} className={styles.backdrop} />
      <canvas ref={outerStars} className={styles.outerStars} />
    </div>
    <header inert={!active} className={styles.header} aria-label="Telescope controls">
      <button type="button" className={styles.back} onClick={onClose}><ArrowLeft aria-hidden="true" />{backLabel}</button>
      {!unavailable && <div className={styles.subject} key={aimedRegion ?? "space"}>
        <strong>{viewedSign ? `${viewedSign.glyph}  ${viewedSign.title}` : viewedSkill?.name ?? "Deep space"}</strong>
        {viewedSign ? <small>The {viewedSign.counterpart}</small>
          : viewedSkill && <small>{viewedSkill.stars.length} skill stars</small>}
      </div>}
      {!unavailable && <div className={styles.zoom} role="group" aria-label="Magnification">
        <button ref={zoomOut} type="button" onClick={() => zoomBy(1 / 1.3)} aria-label="Zoom out"><Minus aria-hidden="true" /></button>
        <span ref={magnification} aria-label="Sky magnification">{Math.round(START_VIEW.zoom * 100)}%</span>
        <button ref={zoomIn} type="button" onClick={() => zoomBy(1.3)} aria-label="Zoom in"><Plus aria-hidden="true" /></button>
      </div>}
    </header>
    {unavailable ? <div className={styles.listWrap}>
      <h1 id="sky-title">Skills, in plain text</h1>
      <p>The sky could not be displayed. Every skill is available below.</p>
      <SkillList groups={SKILL_GROUPS} found={new Set(found)} />
    </div> : <>
      <div inert={!active} ref={stage} className={styles.stage}>
        <canvas ref={sky} className={styles.layer} aria-hidden="true" />
        <canvas ref={objects} className={styles.layer} aria-hidden="true" />
        {SKILL_STARS.map(star => <button key={star.key} ref={el => { if (el) buttons.current.set(star.key, el); else buttons.current.delete(star.key); }}
          type="button" className={styles.starButton} data-aimed={star.group.id === aimedRegion} aria-label={`${star.skill.name}, ${star.group.name}`}
          onClick={e => { if (!e.detail || !dragged.current) inspect(star); }}>
          <span>{star.skill.name}</span>
        </button>)}
        <div className={styles.calibration} aria-hidden="true" />
        <div className={styles.crosshair} aria-hidden="true" />
      </div>
      <nav inert={!active} className={styles.chart} aria-label="Skill sky chart">
        <div className={styles.chartHead}><Compass aria-hidden="true" /><div>
          <h1 id="sky-title">Constellation atlas</h1>
          <small>{zodiacMode ? "12 zodiac signs" : `${SKILL_COUNT} skill stars`}</small>
        </div>{!zodiacMode && <span aria-label={`${found.length} of ${GROUP_COUNT} groups explored`}>{found.length}/{GROUP_COUNT}</span>}
          <button type="button" className={styles.chartToggle} aria-expanded={chartOpen} aria-controls="finder-regions"
            aria-label={chartOpen ? "Collapse finder chart" : "Expand finder chart"} onClick={() => setChartOpen(open => !open)}><ChevronDown /></button>
        </div>
        <div id="finder-regions" className={styles.chartContents} hidden={!chartOpen}>
        <div className={styles.switcher} role="group" aria-label="Atlas view">
          <button type="button" aria-pressed={!zodiacMode} onClick={() => switchAtlas(false)}>Skills</button>
          <button type="button" aria-pressed={zodiacMode} onClick={() => switchAtlas(true)}>Zodiac</button>
        </div>
        <div className={styles.plot} style={{ aspectRatio: `${WORLD.x} / ${WORLD.y}` }}>
          <svg viewBox={`${-WORLD.x} ${-WORLD.y} ${WORLD.x * 2} ${WORLD.y * 2}`} preserveAspectRatio="none" aria-hidden="true">
            {[600, 1200, 1800].map(r => <circle key={r} r={r} className={styles.chartRing} />)}
            {chartRegions.map(region => <g key={region.id} fill={region.tint}>
              <path d={region.links.map(({ from, to }) => `M${from.x},${from.y}L${to.x},${to.y}`).join(" ")} fill="none" stroke={region.tint} strokeWidth="13" opacity=".6" />
              {region.stars.map(star => <circle key={star.key} cx={star.x} cy={star.y} r="18" />)}
            </g>)}
            <circle cx={BLACK_HOLE.x} cy={BLACK_HOLE.y} r="95" fill="#040912" stroke="#cfac85" strokeWidth="18" />
            <ellipse cx={RINGED_PLANET.x} cy={RINGED_PLANET.y} rx="135" ry="38" fill="none" stroke="#cfac85" strokeWidth="16" />
            <circle ref={field} className={styles.chartField} />
          </svg>
          {targets.map(region => <button key={region.id} type="button" tabIndex={-1} title={region.name} aria-label={`Map marker ${region.number}: ${region.name}`} data-active={aimedRegion === region.id}
            style={{ color: region.tint, left: `${50 + region.centre.x / WORLD.x * 50}%`, top: `${50 + region.centre.y / WORLD.y * 50}%` }}
            onClick={() => aim(region.id)}>{region.number}</button>)}
        </div>
        <p className={styles.chartHint}>{zodiacMode ? "Find a zodiac creature" : "Aim at a constellation"}</p>
        <div className={styles.legend} data-zodiac={zodiacMode}>
          {targets.map(region => <button type="button" key={region.id} onClick={() => aim(region.id)} aria-label={`Aim at ${region.name}${found.includes(region.id) ? ", explored" : ""}`}
            aria-pressed={aimedRegion === region.id}>
            <span className={styles.badge} style={{ color: region.tint }}>{region.number}</span>
            <span className={styles.regionName}>{region.name}</span>
            {found.includes(region.id) && <Check aria-hidden="true" />}
          </button>)}
        </div>
        </div>
      </nav>
      <footer className={styles.dock}>
        <p>{viewedSign ? "Drag to explore the sky. Zoom in for a closer look." : "Drag to aim. Select a gold star to read its story."}</p>
      </footer>
    </>}
    {selected && <SkillCard group={selected.group} skill={selected.skill} onClose={() => setSelected(null)} />}
  </dialog>;
}
