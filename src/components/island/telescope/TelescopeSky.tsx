"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, Check, ChevronDown, Compass, Minus, Plus } from "lucide-react";
import { PIP_ATLAS, zodiacImage } from "@/lib/island/assets";
import { GROUP_COUNT, SKILL_COUNT, SKILL_GROUPS } from "@/lib/island/skills/skills";
import {
  BLACK_HOLE, CREATURES, GROUP_POSITIONS, GROUP_SIZE, RINGED_PLANET, SKILL_STARS, START_VIEW, SUN, WORLD, ZOOM,
  chartRadius, clampView, eyepieceView, lensRadius, toScreen, viewOnGroup, zoomAt, type View,
} from "@/lib/island/skills/sky";
import { SkillCard, SkillList } from "./SkillPanels";
import { drawSpaceBodies } from "./sky-bodies";
import { prepareSky } from "./sky-shader";
import { createSkySparks } from "./sky-sparks";
import { animatedZodiac } from "./zodiac-motion";
import styles from "./telescope.module.css";

type Props = { found: readonly string[]; onFound: (id: string) => void; reducedMotion: boolean; onClose: () => void };
type SkillStar = (typeof SKILL_STARS)[number];
const chartRegions = SKILL_GROUPS.map((group, i) => ({
  ...group, number: String(i + 1).padStart(2, "0"), centre: GROUP_POSITIONS[group.id],
  tint: ["#90decf", "#c5a9ed", "#9ac9ff", "#f1b3c9", "#edd399", "#b8dbaa"][i],
  stars: SKILL_STARS.filter(star => star.group === group),
}));

export default function TelescopeSky({ found, onFound, reducedMotion, onClose }: Props) {
  const [unavailable, setUnavailable] = useState(false);
  const [selected, setSelected] = useState<SkillStar | null>(null);
  const [aimedRegion, setAimedRegion] = useState<string | null>(null);
  const [chartOpen, setChartOpen] = useState(() => !window.matchMedia("(max-width: 600px), (max-height: 480px)").matches);
  const dialog = useRef<HTMLDialogElement>(null), stage = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLCanvasElement>(null), objects = useRef<HTMLCanvasElement>(null);
  const field = useRef<SVGCircleElement>(null);
  const magnification = useRef<HTMLSpanElement>(null);
  const zoomIn = useRef<HTMLButtonElement>(null), zoomOut = useRef<HTMLButtonElement>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const view = useRef<View>({ ...START_VIEW }), goal = useRef<View | null>(null);
  const dirty = useRef(true), dragged = useRef(false), reading = useRef(false);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => { reading.current = !!selected; }, [selected]);

  const zoomBy = useCallback((factor: number) => {
    goal.current = null;
    view.current = clampView({ ...view.current, zoom: view.current.zoom * factor });
    dirty.current = true;
  }, []);
  const aim = (id: string) => {
    const el = stage.current;
    if (!el) return;
    const target = viewOnGroup(id, Math.min(1.05, lensRadius(el.clientWidth, el.clientHeight) * .81 / (GROUP_SIZE * .78)));
    if (reducedMotion) { goal.current = null; view.current = target; }
    else goal.current = target;
    dirty.current = true;
  };
  const inspect = (star: SkillStar) => {
    if (!found.includes(star.group.id)) onFound(star.group.id);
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
    try { scene = prepareSky(gl); } catch (error) { fail(error); return; }
    const u = scene.uniforms;
    const atlas = new Image();
    atlas.onload = () => { dirty.current = true; };
    atlas.onerror = () => fail("Planet artwork could not load.");
    atlas.src = PIP_ATLAS;
    const creatures = new Map<string, HTMLImageElement>();
    const animators = new Map<string, ReturnType<typeof animatedZodiac>>();
    const drawSparks = createSkySparks();
    let w = 1, h = 1, dpr = 1;
    const resize = () => {
      w = Math.max(1, el.clientWidth); h = Math.max(1, el.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      glEl.width = overlay.width = Math.round(w * dpr); glEl.height = overlay.height = Math.round(h * dpr);
      gl.viewport(0, 0, glEl.width, glEl.height);
      dirty.current = true;
    };
    const observer = new ResizeObserver(resize); observer.observe(el); resize();
    const pointers = new Map<number, { x: number; y: number }>(), keys = new Set<string>();
    const eye = { x: 0, y: 0 }, eyeGoal = { x: 0, y: 0 };
    const centreEye = () => { eyeGoal.x = eyeGoal.y = 0; };
    const restEye = () => { eyeGoal.x = eye.x; eyeGoal.y = eye.y; };
    const hover = (e: PointerEvent) => {
      if (reducedMotion || e.pointerType !== "mouse" || e.buttons || pointers.size || reading.current) return;
      if (e.target instanceof Element && e.target.closest("button")) { restEye(); return; }
      const box = el.getBoundingClientRect(), radius = lensRadius(w, h);
      const dx = e.clientX - box.left - w / 2, dy = e.clientY - box.top - h / 2;
      const travel = Math.min(20, radius * .065), scale = travel / Math.max(1, radius, Math.hypot(dx, dy));
      eyeGoal.x = dx * scale; eyeGoal.y = dy * scale;
    };
    let distanceMoved = 0;
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      restEye();
      distanceMoved = 0; dragged.current = pointers.size > 1; goal.current = null;
      el.dataset.grabbing = "true";
    };
    const move = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      distanceMoved += Math.hypot(dx, dy);
      if (distanceMoved > 5) dragged.current = true;
      const v = view.current;
      if (pointers.size === 1) view.current = clampView({ ...v, x: v.x - dx / v.zoom, y: v.y - dy / v.zoom });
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
      delete el.dataset.grabbing;
      if (!(e.target instanceof Node && el.contains(e.target))) centreEye();
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault(); goal.current = null;
      const box = el.getBoundingClientRect();
      restEye();
      view.current = zoomAt(view.current, Math.exp(-e.deltaY * .0016), e.clientX - box.left + eye.x, e.clientY - box.top + eye.y, w, h);
      dirty.current = true;
    };
    const keydown = (e: KeyboardEvent) => {
      if (reading.current || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) { keys.add(e.key); goal.current = null; }
      else if (e.key === "+" || e.key === "=") zoomBy(1.25);
      else if (e.key === "-") zoomBy(.8);
      else return;
      e.preventDefault();
    };
    const keyup = (e: KeyboardEvent) => { keys.delete(e.key); };
    const blur = () => { keys.clear(); pointers.clear(); centreEye(); delete el.dataset.grabbing; };
    const leave = () => { if (!pointers.size) centreEye(); };
    el.addEventListener("pointermove", hover); el.addEventListener("pointerleave", leave);
    el.addEventListener("focusin", restEye);
    const lost = () => fail("The graphics context was lost.");
    glEl.addEventListener("webglcontextlost", lost);
    el.addEventListener("pointerdown", down); el.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    window.addEventListener("keydown", keydown); window.addEventListener("keyup", keyup); window.addEventListener("blur", blur);

    let frame = 0, time = 0, last = performance.now(), nextFrame = 0, lastRegion: string | null | undefined;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (document.hidden || reading.current) { keys.clear(); last = now; nextFrame = now; return; }
      if (now < nextFrame) return;
      nextFrame = Math.max(nextFrame + 1000 / 60, now);
      const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
      if (reducedMotion && !dirty.current && !keys.size && !goal.current) return;
      if (!reducedMotion) time += dt;
      let v = view.current;
      const dest = goal.current;
      if (dest) {
        const k = 1 - Math.exp(-dt * 7);
        if (Math.hypot(dest.x - v.x, dest.y - v.y) < 1 && Math.abs(v.zoom - dest.zoom) < .002) { v = dest; goal.current = null; }
        else v = { x: v.x + (dest.x - v.x) * k, y: v.y + (dest.y - v.y) * k, zoom: v.zoom + (dest.zoom - v.zoom) * k };
      }
      if (keys.size) {
        const step = dt * 480 / v.zoom;
        v = clampView({ ...v, x: v.x + step * (+keys.has("ArrowRight") - +keys.has("ArrowLeft")), y: v.y + step * (+keys.has("ArrowDown") - +keys.has("ArrowUp")) });
      }
      view.current = v;
      if (!reducedMotion) {
        if (dest || keys.size) centreEye();
        const ease = 1 - Math.exp(-dt * 10);
        eye.x += (eyeGoal.x - eye.x) * ease; eye.y += (eyeGoal.y - eye.y) * ease;
        v = eyepieceView(v, eye.x, eye.y);
      }
      gl.uniform2f(u.R, glEl.width, glEl.height); gl.uniform2f(u.C, v.x, v.y);
      gl.uniform2f(u.BH, BLACK_HOLE.x, BLACK_HOLE.y); gl.uniform1f(u.BR, BLACK_HOLE.r * BLACK_HOLE.depth); gl.uniform2f(u.SUN, SUN.x, SUN.y);
      gl.uniform1f(u.ZB, v.zoom * dpr); gl.uniform1f(u.T, time); gl.uniform1f(u.Q, w < 700 ? 1 : 2);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      const radius = lensRadius(w, h);
      for (const [i, creature] of CREATURES.entries()) {
        const depth = .55 + i % 4 * .08;
        const p = toScreen(v, w, h, creature.x, creature.y, depth), size = creature.width * v.zoom * .78;
        if (Math.hypot(p.x - w / 2, p.y - h / 2) > radius + size) continue;
        let image = creatures.get(creature.name);
        if (!image) {
          image = new Image(); image.onload = () => { dirty.current = true; };
          image.onerror = () => fail(`The ${creature.name} artwork could not load.`);
          image.src = zodiacImage(creature.name); creatures.set(creature.name, image);
        }
        if (!image.naturalWidth) continue;
        ctx.globalAlpha = .58;
        if (reducedMotion) {
          const height = size * image.naturalHeight / image.naturalWidth;
          ctx.drawImage(image, p.x - size / 2, p.y - height / 2, size, height);
        } else {
          let animate = animators.get(creature.name);
          if (!animate) { animate = animatedZodiac(image, creature.name, i / CREATURES.length); animators.set(creature.name, animate); }
          animate(ctx, p.x, p.y, size, time + i * 1.9);
        }
      }
      ctx.globalAlpha = 1;
      if (atlas.naturalWidth) drawSpaceBodies(ctx, atlas, w, h, v, time);
      drawSparks(ctx, v, w, h, time, reducedMotion);
      for (const star of SKILL_STARS) {
        const button = buttons.current.get(star.key);
        if (!button) continue;
        const p = toScreen(v, w, h, star.x, star.y);
        button.hidden = Math.hypot(p.x - w / 2, p.y - h / 2) > radius - 14;
        if (!button.hidden) button.style.transform = `translate(${p.x - 16}px,${p.y - 16}px)`;
      }
      field.current?.setAttribute("cx", String(v.x)); field.current?.setAttribute("cy", String(v.y));
      field.current?.setAttribute("r", String(chartRadius(v, w, h)));
      const currentRegion = chartRegions.find(({ centre }) => Math.hypot(v.x - centre.x, v.y - centre.y) < GROUP_SIZE * .78)?.id ?? null;
      if (currentRegion !== lastRegion) { lastRegion = currentRegion; setAimedRegion(currentRegion); }
      const zoomLabel = `${Math.round(v.zoom * 100)}%`;
      if (magnification.current && magnification.current.textContent !== zoomLabel) magnification.current.textContent = zoomLabel;
      if (zoomIn.current) zoomIn.current.disabled = v.zoom >= ZOOM.max;
      if (zoomOut.current) zoomOut.current.disabled = v.zoom <= ZOOM.min;
      dirty.current = false;
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame); observer.disconnect(); scene.dispose();
      for (const image of [atlas, ...creatures.values()]) image.onload = image.onerror = null;
      glEl.removeEventListener("webglcontextlost", lost); el.removeEventListener("pointerdown", down); el.removeEventListener("wheel", wheel);
      el.removeEventListener("pointermove", hover); el.removeEventListener("pointerleave", leave); el.removeEventListener("focusin", restEye);
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
      window.removeEventListener("keydown", keydown); window.removeEventListener("keyup", keyup); window.removeEventListener("blur", blur);
    };
  }, [unavailable, reducedMotion, zoomBy]);

  return <dialog ref={dialog} className={styles.root} data-mode={unavailable ? "list" : "sky"} aria-labelledby="sky-title"
    onCancel={e => { if (e.target === e.currentTarget) { e.preventDefault(); onClose(); } }}>
    <header className={`${styles.header} portfolio-nav-wash h-14 sm:h-16 px-4 sm:px-6 md:px-14`} aria-label="Telescope controls">
      <button type="button" className={styles.back} onClick={onClose}><ArrowLeft aria-hidden="true" />Back to cottage</button>
      {!unavailable && <div className={styles.zoom} role="group" aria-label="Magnification">
        <button ref={zoomOut} type="button" onClick={() => zoomBy(1 / 1.3)} aria-label="Zoom out"><Minus aria-hidden="true" /><span className="hidden sm:inline">Zoom out</span></button>
        <span ref={magnification} aria-label="Sky magnification">{Math.round(START_VIEW.zoom * 100)}%</span>
        <button ref={zoomIn} type="button" onClick={() => zoomBy(1.3)} aria-label="Zoom in"><Plus aria-hidden="true" /><span className="hidden sm:inline">Zoom in</span></button>
      </div>}
    </header>
    {unavailable ? <div className={styles.listWrap}>
      <h1 id="sky-title">Skills, in plain text</h1>
      <p>The sky could not be displayed. Every skill is available below.</p>
      <SkillList groups={SKILL_GROUPS} found={new Set(found)} />
    </div> : <>
      <div ref={stage} className={styles.stage}>
        <canvas ref={sky} className={styles.layer} aria-hidden="true" />
        <canvas ref={objects} className={styles.layer} aria-hidden="true" />
        {SKILL_STARS.map(star => <button key={star.key} ref={el => { if (el) buttons.current.set(star.key, el); else buttons.current.delete(star.key); }}
          type="button" className={styles.starButton} aria-label={`${star.skill.name}, ${star.group.name}`}
          onClick={e => { if (!e.detail || !dragged.current) inspect(star); }}>
          <span>{star.skill.name}</span>
        </button>)}
        <div className={styles.crosshair} aria-hidden="true" />
      </div>
      <nav className={styles.chart} aria-label="Skill sky chart">
        <div className={styles.chartHead}><Compass aria-hidden="true" /><div>
          <small>Finder chart · {SKILL_COUNT} skill stars</small><h1 id="sky-title">Constellation atlas</h1>
        </div><span aria-label={`${found.length} of ${GROUP_COUNT} groups explored`}>{found.length}/{GROUP_COUNT}</span>
          <button type="button" className={styles.chartToggle} aria-expanded={chartOpen} aria-controls="finder-regions"
            aria-label={chartOpen ? "Collapse finder chart" : "Expand finder chart"} onClick={() => setChartOpen(open => !open)}><ChevronDown /></button>
        </div>
        <div id="finder-regions" className={styles.chartContents} hidden={!chartOpen}>
        <div className={styles.plot} style={{ aspectRatio: `${WORLD.x} / ${WORLD.y}` }}>
          <svg viewBox={`${-WORLD.x} ${-WORLD.y} ${WORLD.x * 2} ${WORLD.y * 2}`} preserveAspectRatio="none" aria-hidden="true">
            {[600, 1200, 1800].map(r => <circle key={r} r={r} className={styles.chartRing} />)}
            {chartRegions.map(region => <g key={region.id} fill={region.tint}>
              <polyline points={region.stars.slice(0, 5).map(s => `${s.x},${s.y}`).join(" ")} fill="none" stroke={region.tint} strokeWidth="13" opacity=".6" />
              {region.stars.map(star => <circle key={star.key} cx={star.x} cy={star.y} r="18" />)}
            </g>)}
            <circle cx={BLACK_HOLE.x} cy={BLACK_HOLE.y} r="95" fill="#040912" stroke="#cfac85" strokeWidth="18" />
            <ellipse cx={RINGED_PLANET.x} cy={RINGED_PLANET.y} rx="135" ry="38" fill="none" stroke="#cfac85" strokeWidth="16" />
            <circle ref={field} className={styles.chartField} />
          </svg>
          {chartRegions.map(region => <button key={region.id} type="button" tabIndex={-1} title={region.name} aria-label={`Map marker ${region.number}: ${region.name}`} data-active={aimedRegion === region.id}
            style={{ color: region.tint, left: `${50 + region.centre.x / WORLD.x * 50}%`, top: `${50 + region.centre.y / WORLD.y * 50}%` }}
            onClick={() => aim(region.id)}>{region.number}</button>)}
        </div>
        <p className={styles.chartHint}>Choose a constellation to aim.</p>
        <div className={styles.legend}>
          {chartRegions.map(region => <button type="button" key={region.id} onClick={() => aim(region.id)} aria-label={`Aim at ${region.name}${found.includes(region.id) ? ", explored" : ""}`}
            aria-pressed={aimedRegion === region.id}>
            <span className={styles.badge} style={{ color: region.tint }}>{region.number}</span>
            <span className={styles.regionName}>{region.name}</span>
            {found.includes(region.id) && <Check aria-hidden="true" />}
          </button>)}
        </div>
        </div>
      </nav>
      <footer className={styles.dock}>
        <p>{!reducedMotion && <span className={styles.parallaxHint}>Move the pointer for depth. </span>}Drag or use arrows to aim. Select a bright star to read its story.</p>
      </footer>
    </>}
    {selected && <SkillCard group={selected.group} skill={selected.skill} onClose={() => setSelected(null)} />}
  </dialog>;
}
