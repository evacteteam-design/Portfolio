"use client";

import { DEEP_FIELD } from "@/lib/island/assets";
import type { SailMotion } from "@/lib/island/world/channels";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import dynamic from "next/dynamic";
import { preload } from "react-dom";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type PointerEvent, type RefObject } from "react";
import { Footprints, Volume2, VolumeX, Route, Hand, Anchor } from "lucide-react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { BOAT_DECK, HOME, boardingPort, landingPort, boundaryHint, jettyAt, sailStep, type Port } from "@/lib/island/world/channels";
import { cruiseStep, joinPassage, STRAIT, type Cruise } from "@/lib/island/world/passage";
import { Button } from "@akhil-vanga/design-system";
import { landmarkAt } from "@/lib/island/world/landmarks";
import { Village } from "./Village";
import { CoastalLife } from "./CoastalLife";
import { Wayfinding } from "./Wayfinding";
import { SeaEncounters } from "./SeaEncounters";
import { SeaLife } from "./SeaLife";
import { SailingBoat } from "./SailingBoat";
import { cameraDistanceBeforeWall, COTTAGE_DOOR, groundHeightAt, insideCottage, resolveIslandMovement } from "@/lib/island/world/island-collision";
import { BEACH_BOTTLE, DOCK_ENTRY, PIP_PERCH, islandHeight, isSand, onDock, onPath, WATER_LEVEL } from "@/lib/island/world/island-layout";
import { hotspotsFor, nearestHotspot, type Hotspot, type HotspotId, type PanelId } from "@/lib/island/house/house-layout";
import { panelContent } from "@/lib/island/house/house-content";
import { advancePier, capturePierShot, pierFrame, walkingFov, type PierFrame, type PierPhase } from "@/lib/island/world/pier-shot";
import { night, sunDirection, moonDirection } from "@/lib/island/world/night";
import { getMusicState, playCue, playPipChirp, playStep, setMusic, subscribeMusic } from "@/lib/island/game/audio";
import { shortestTurn, stickAmount } from "@/lib/island/game/movement";
import { cameraLookStep } from "@/lib/island/game/camera-look";
import { objectiveFor } from "@/lib/island/game/world-guide";
import { HOTSPOT_LABELS, petTargetAt, type PetTarget, type Place } from "@/lib/island/game/world-places";
import { DEFAULT_SAVE, DISCOVERABLE, LOOK_SPEED, QUALITY_DPR, loadSave, persistSave, recordConstellation, recordDiscovery, type WorldSave, type WorldSettings } from "@/lib/island/game/world-save";
import { SettingsDialog } from "../hud/SettingsDialog";
import { HUD_MESSAGE_MS, WorldHud } from "../hud/WorldHud";
import { WorldMapDialog } from "../hud/WorldMapDialog";
import type { PlayerView } from "../hud/Minimap";
import hud from "../hud/world-hud.module.css";
import { HotspotMarkers } from "../house/HotspotMarkers";
import { HousePanel } from "../house/HousePanel";
import { CabinFurniture } from "../house/CabinFurniture";
import { IslandCottage } from "../house/IslandCottage";
import { IslandDock } from "./IslandDock";
import { RenderBudget } from "./RenderBudget";
import { IslandLandscape } from "./IslandLandscape";
import { Eyepiece, type ScopeShot } from "../telescope/Eyepiece";
import { travellerCoverage, type ScopePhase, type ScopeTimeline } from "@/lib/island/skills/eyepiece";
import { IslandTraveller, type TravellerMove, type TravellerStatus } from "../player/IslandTraveller";
import styles from "../island.module.css";

type Voyage = {
  cruising: boolean;
  pilot: (at: THREE.Vector3, dt: number, steering: boolean) => THREE.Vector3 | null;
  port: Port;
  aboard: boolean;
  motion: RefObject<SailMotion>;
};
type MovementInput = { x: number; z: number };

const coarsePointer = () => window.matchMedia("(any-pointer: coarse), (max-width: 600px)").matches;
function subscribePointer(change: () => void) {
  const media = window.matchMedia("(any-pointer: coarse), (max-width: 600px)");
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}

function PromptAnchor({ button, hotspot, targetPosition, player }: {
  button: RefObject<HTMLButtonElement | null>;
  hotspot: Hotspot | null;
  targetPosition?: [number, number, number];
  player: RefObject<THREE.Vector3>;
}) {
  const point = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    const element = button.current;
    if (!element) return;
    camera.updateMatrixWorld();
    if (targetPosition) point.fromArray(targetPosition);
    else if (hotspot) point.fromArray(hotspot.position);
    else point.set(COTTAGE_DOOR.x, 2.2, COTTAGE_DOOR.z);
    point.project(camera);
    // Keep the prompt clear of the traveller's face when standing over a low object.
    if (Math.abs(point.x) * size.width < 190 && point.y < .12 && point.y > -.32) {
      point.copy(player.current);
      point.y += 2.2;
      point.project(camera);
    }
    // Keep the action reachable beside the traveller if the nearby object is behind the camera.
    if (Math.abs(point.x) > 1 || Math.abs(point.y) > 1 || Math.abs(point.z) > 1) {
      point.copy(player.current);
      point.y += 1.8;
      point.project(camera);
    }
    const x = Math.round((point.x + 1) * size.width / 2);
    const y = Math.round((1 - point.y) * size.height / 2);
    element.style.transform = `translate(clamp(8px, calc(${x}px - 50%), calc(${size.width - 8}px - 100%)), clamp(8px, calc(${y}px - 100% - 10px), calc(${size.height - 8}px - 100%)))`;
    element.style.visibility = "visible";
  });
  return null;
}

function FollowCamera({ voyage, paused, player, doorOpen, view, lookSpeed, reducedMotion }: {
  voyage: Voyage;
  paused: boolean;
  player: RefObject<THREE.Vector3>;
  doorOpen: boolean;
  view: RefObject<PlayerView>;
  lookSpeed: number;
  reducedMotion: boolean;
}) {
  const { camera, gl } = useThree();
  const orbitCamera = useMemo(() => camera.clone(), [camera]);
  const controls = useRef<OrbitControls | null>(null);
  const manual = useRef(0);
  const lastPlayer = useRef(new THREE.Vector3(0, 0.08, 14));
  const looking = useRef(false);
  const open = useRef(doorOpen);
  const follow = useMemo(() => ({
    movement: new THREE.Vector3(), offset: new THREE.Vector3(), turn: new THREE.Spherical(),
    drift: new THREE.Vector3(), pace: 0, inside: 0, orbit: new THREE.Spherical(8.1, 1.355, 0), clearance: 16,
  }), []);
  const followTarget = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => { open.current = doorOpen; }, [doorOpen]);
  useEffect(() => {
    const instance = new OrbitControls(orbitCamera, gl.domElement);
    // Only smooth once per animation frame. OrbitControls also updates on every DOM event.
    instance.enableDamping = false;
    instance.minPolarAngle = .35;
    instance.enablePan = false;
    instance.minDistance = 0.3;
    instance.maxDistance = 16;
    instance.target.copy(player.current);
    instance.target.y += 1.35;
    const sail = player.current.z === STRAIT[2];
    orbitCamera.position.set(0, sail ? .272 : .216, 1).setLength(sail ? 10.4 : 8.1).add(instance.target);
    lastPlayer.current.copy(player.current);
    instance.maxPolarAngle = Math.PI * .61;
    controls.current = instance;
    instance.update();
    const element = gl.domElement;
    // OrbitControls handles mouse drags, touch and pinch without locking the cursor.
    const focus = () => {
      manual.current = 5;
      if (instance.enabled) element.closest<HTMLElement>("[data-island-controls]")?.focus({ preventScroll: true });
    };
    const start = () => { looking.current = true; focus(); };
    const end = () => { looking.current = false; manual.current = 5; };
    instance.addEventListener("start", start);
    instance.addEventListener("end", end);
    element.addEventListener("pointerdown", focus);
    element.addEventListener("wheel", focus, { passive: true });
    return () => {
      instance.removeEventListener("start", start);
      instance.removeEventListener("end", end);
      element.removeEventListener("pointerdown", focus);
      element.removeEventListener("wheel", focus);
      instance.dispose();
      controls.current = null;
    };
  }, [orbitCamera, gl, player]);
  useFrame((_, delta) => {
    const instance = controls.current;
    if (!instance) return;
    instance.enabled = !paused;
    if (paused) return;
    instance.rotateSpeed = lookSpeed * .48;
    instance.minDistance = voyage.aboard ? 6.4 : 2.6;
    instance.maxPolarAngle = voyage.aboard ? 1.56 : Math.PI * .61;
    const indoors = insideCottage(player.current);
    const movement = follow.movement.subVectors(player.current, lastPlayer.current);
    const dt = Math.min(delta, .064);
    const jump = movement.lengthSq() > 3 || reducedMotion;
    // Small damped follow-through, cleared on fast travel. Orbit and collision stay authoritative.
    if (jump || !dt) follow.drift.setScalar(0);
    else {
      const drag = Math.exp(-9 * dt);
      follow.drift.multiplyScalar(drag).addScaledVector(movement, -.78 * (1 - drag) / (9 * dt));
    }
    follow.pace = jump ? 0 : THREE.MathUtils.damp(follow.pace, Math.min(1, movement.length() / Math.max(.001, 5 * dt)), 5, dt);
    follow.inside = reducedMotion ? Number(indoors) : THREE.MathUtils.damp(follow.inside, Number(indoors), 4, dt);
    orbitCamera.position.add(movement);
    instance.target.copy(player.current);
    instance.target.y += 1.35;
    if (movement.lengthSq() > 3) {
      const angle = voyage.aboard ? voyage.motion.current.heading + Math.PI : voyage.port === HOME ? 0 : voyage.port.yaw;
      follow.orbit.set(voyage.aboard ? 10.4 : 8.1, voyage.aboard ? 1.31 : 1.355, angle);
      orbitCamera.position.setFromSpherical(follow.orbit).add(instance.target);
    }
    manual.current = Math.max(0, manual.current - dt);
    if (voyage.cruising && !manual.current && !looking.current) {
      const rel = follow.turn.setFromVector3(follow.offset.subVectors(orbitCamera.position, instance.target));
      rel.theta += shortestTurn(voyage.motion.current.heading + Math.PI - rel.theta) * (1 - Math.exp(-3.5 * dt));
      rel.phi = THREE.MathUtils.damp(rel.phi, 1.36, 2.6, dt);
      orbitCamera.position.setFromSpherical(rel).add(instance.target);
    }
    instance.update();
    const { orbit, offset } = follow;
    const desired = follow.turn.setFromVector3(offset.subVectors(orbitCamera.position, instance.target));
    orbit.theta += cameraLookStep(shortestTurn(desired.theta - orbit.theta), dt, reducedMotion);
    orbit.phi += cameraLookStep(desired.phi - orbit.phi, dt, reducedMotion);
    orbit.radius = reducedMotion ? desired.radius : THREE.MathUtils.damp(orbit.radius, desired.radius, 14, dt);
    offset.setFromSpherical(orbit).add(follow.drift).add(instance.target);
    if (indoors) {
      camera.position.copy(offset);
      camera.position.y = Math.max(camera.position.y, player.current.y + .5);
      follow.clearance = 16;
    } else {
      const allowed = cameraDistanceBeforeWall(instance.target, offset, open.current);
      offset.sub(instance.target);
      // Retract immediately against a wall and ease the arm out after clearing it.
      follow.clearance = jump ? allowed : Math.min(allowed, THREE.MathUtils.damp(follow.clearance, 16, 6, dt));
      camera.position.copy(instance.target).add(offset.setLength(follow.clearance));
      // Keep the camera above rolling ground, the pier ramp and the sea surface.
      const floor = Math.max(groundHeightAt(camera.position.x, camera.position.z), WATER_LEVEL) + 0.5;
      if (camera.position.y < floor) camera.position.y = floor;
    }
    followTarget.copy(instance.target).addScaledVector(follow.drift, .45);
    // Put the player just below centre and leave sky above the cottage.
    followTarget.y += voyage.aboard ? 1.52 : (.86 - .86 * follow.inside) * Math.min(1, camera.position.distanceTo(instance.target) / 8);
    if (camera instanceof THREE.PerspectiveCamera) {
      const fov = voyage.aboard
        ? Math.max(53, walkingFov(camera.aspect) + 4) + follow.pace * 1.8
        : walkingFov(camera.aspect) + follow.pace * 3 - follow.inside * 3;
      if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    }
    camera.lookAt(followTarget);
    if (process.env.NODE_ENV !== "production" && window.location.search.includes("topdown")) {
      camera.position.set(player.current.x, 24, player.current.z + 0.01);
      camera.lookAt(player.current.x, 0, player.current.z);
    }
    lastPlayer.current.copy(player.current);
    // The minimap reads this straight from the ref, so walking never re-renders React.
    const forward = instance.target.x - camera.position.x;
    const depth = instance.target.z - camera.position.z;
    view.current.x = player.current.x;
    view.current.z = player.current.z;
    view.current.yaw = Math.atan2(forward, -depth);
  });
  return null;
}

function WorldScene({ voyage, shot, reducedMotion, doorOpen, player, view, lookSpeed, teleport, touch, onPlayerMove, onTravellerStatus, furniture, paused, nearest, nightOn, lampOn, fireLit, pier, pipPetKey }: {
  voyage: Voyage;
  shot: ScopeShot;
  reducedMotion: boolean;
  doorOpen: boolean;
  player: RefObject<THREE.Vector3>;
  view: RefObject<PlayerView>;
  lookSpeed: number;
  teleport: { key: number; position: [number, number, number] } | null;
  touch: RefObject<MovementInput>;
  onPlayerMove: (position: THREE.Vector3) => void;
  onTravellerStatus: (status: TravellerStatus) => void;
  furniture: boolean;
  paused: boolean;
  nearest: RefObject<string | null>;
  nightOn: boolean;
  lampOn: boolean;
  fireLit: boolean;
  pier: {
    phase: PierPhase;
    frame: RefObject<PierFrame>;
    finish: (phase: "walking" | "watching") => void;
  };
  pipPetKey: number;
}) {
  const stargazing = pier.phase !== "walking";
  const camera = useThree((state) => state.camera);
  const renderer = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const [inside, setInside] = useState(false);
  const insideRef = useRef(false);
  const hemisphere = useRef<THREE.HemisphereLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const lampLight = useRef<THREE.PointLight>(null);
  const hearth = useRef<THREE.PointLight>(null);
  const day = useMemo(() => ({ fog: new THREE.Color("#6cbde7"), sun: new THREE.Color("#fff0c7"), sky: new THREE.Color("#e8f6ff") }), []);
  const dusk = useMemo(() => ({ fog: new THREE.Color("#183656"), sun: new THREE.Color("#9cc9ff"), sky: new THREE.Color("#71baff") }), []);
  const amber = useMemo(() => ({ fog: new THREE.Color("#ffbe78"), sun: new THREE.Color("#ff993f") }), []);
  const blended = useMemo(() => new THREE.Color(), []);
  const pierLight = useRef<THREE.PointLight>(null);
  const path = useRef<ReturnType<typeof capturePierShot> | null>(null);
  const initialNight = useRef(nightOn);
  useLayoutEffect(() => { night.value = initialNight.current ? 1 : 0; }, []);
  // Advance one clock before the traveller, camera and sky draw this frame.
  useFrame((_, delta) => {
    if (!stargazing || !(camera instanceof THREE.PerspectiveCamera)) {
      path.current = null;
      night.value = reducedMotion ? +nightOn : THREE.MathUtils.damp(night.value, +nightOn, .26, Math.min(delta, .1));
      return;
    }
    path.current ??= capturePierShot(camera, player.current);
    const frame = pier.frame.current;
    const previous = frame.progress;
    frame.progress = advancePier(previous, pier.phase, delta, reducedMotion);
    path.current(frame);
    night.value = nightOn ? 1 : THREE.MathUtils.smootherstep(frame.progress, .09, .65);
    if (!reducedMotion && previous < .58 && frame.progress >= .58) playCue("scopeIn");
    if (!reducedMotion && previous > .86 && frame.progress <= .86) playCue("scopeOut");
    if (pier.phase === "entering" && frame.progress === 1) pier.finish("watching");
    if (pier.phase === "leaving" && frame.progress === 0) {
      path.current = null;
      pier.finish("walking");
    }
  }, -1);
  useFrame((_, delta) => {
    const level = night.value;
    const t = reducedMotion ? 0 : _.clock.elapsedTime;
    sunDirection.set(-.36 + .15 * level + .09 * Math.sin(t * .025), .34 - .52 * level + .046 * Math.cos(t * .04), -1).normalize();
    moonDirection.set(.15 + .165 * Math.sin(t * .022), .32 * level - .045 + .04 * Math.sin(t * .036), 1).normalize();
    const gold = Math.sin(level * Math.PI) ** 3;
    if (pierLight.current) pierLight.current.intensity = 4 * level;
    if (hemisphere.current) {
      hemisphere.current.intensity = THREE.MathUtils.lerp(1.55, .77, level);
      hemisphere.current.color.copy(blended.copy(day.sky).lerp(dusk.sky, level));
    }
    if (sun.current) {
      sun.current.intensity = THREE.MathUtils.lerp(2.25, .92, level);
      sun.current.color.copy(blended.copy(day.sun).lerp(dusk.sun, level).lerp(amber.sun, gold));
    }
    if (hearth.current) hearth.current.intensity = 2 + 32 * level;
    if (lampLight.current) lampLight.current.intensity = reducedMotion ? (lampOn ? 18 : 0)
      : THREE.MathUtils.damp(lampLight.current.intensity, lampOn ? 18 : 0, 14, Math.min(delta, .05));
    if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(blended.copy(day.fog).lerp(dusk.fog, level).lerp(amber.fog, gold));
  });
  useLayoutEffect(() => {
    hemisphere.current?.layers.enable(4);
    sun.current?.layers.enable(4);
    // Static geometry casts once, then again only when the cutaway or furnishings change.
    if (sun.current) sun.current.shadow.needsUpdate = true;
  }, [inside, furniture, renderer.shadowMap.enabled]);
  const resolve = useCallback(({ current, proposed }: TravellerMove) => ({
    position: voyage.aboard ? sailStep(current, proposed) : resolveIslandMovement(current, proposed, doorOpen),
  }), [doorOpen, voyage.aboard]);
  const transformDirection = useCallback((direction: THREE.Vector3) => {
    const forward = camera.getWorldDirection(new THREE.Vector3());
    forward.y = 0;
    forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
    return right.multiplyScalar(direction.x).addScaledVector(forward, -direction.z);
  }, [camera]);
  const footfall = useRef(0);
  const moved = (position: THREE.Vector3) => {
    const distance = Math.hypot(position.x - player.current.x, position.z - player.current.z);
    const nextInside = insideCottage(position);
    // Accumulate actual motion so walking into a wall and map jumps stay quiet.
    footfall.current = voyage.aboard || distance > .45 || paused || stargazing ? 0 : footfall.current + distance;
    if (footfall.current >= 1.22) {
      footfall.current -= 1.22;
      playStep(nextInside || onDock(position) || jettyAt(position.x, position.z) ? "wood" : onPath(position.x, position.z) ? "stone"
        : isSand(position.x, position.z) ? "sand" : "grass");
    }
    player.current.copy(position);
    if (nextInside !== insideRef.current) {
      insideRef.current = nextInside;
      setInside(nextInside);
    }
    onPlayerMove(position);
  };

  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const target = window as Window & { __islandWorldMetrics?: () => { position: number[]; calls: number; triangles: number; night: number } };
    target.__islandWorldMetrics = () => ({
      position: player.current.toArray(),
      cameraDistance: camera.position.distanceTo(new THREE.Vector3(player.current.x, player.current.y + 1.35, player.current.z)),
      cameraOffset: [camera.position.x - player.current.x, camera.position.y - player.current.y - 1.35, camera.position.z - player.current.z],
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      night: night.value,
      lampIntensity: lampLight.current?.intensity,
      stargazing, fov: camera instanceof THREE.PerspectiveCamera ? camera.fov : null, fireLit,
    });
    return () => { delete target.__islandWorldMetrics; };
  }, [player, renderer, camera, stargazing, fireLit]);

  return <>
    <hemisphereLight ref={hemisphere} args={["#cdeaff", "#bc9c91", 1]} />
    <directionalLight ref={sun} position={[-27, 34, 19]} intensity={2} color="#ffe2b4" castShadow
      shadow-autoUpdate={false} shadow-mapSize={[1536, 1536]} shadow-bias={-.00025} shadow-normalBias={.035}
      shadow-camera-left={-32} shadow-camera-right={32} shadow-camera-top={32} shadow-camera-bottom={-32}
      shadow-camera-near={1} shadow-camera-far={100} shadow-radius={2.2} />
    <directionalLight position={[3, 5, -9]} intensity={.53} color="#acddff" />
    <pointLight ref={pierLight} position={[-1.25, 1.65, 29.15]} color="#ffb258" intensity={0} distance={5} decay={1.55} />
    <pointLight ref={hearth} position={[-2.7, 3.1, -6.5]} color="#ffbd75" distance={13} decay={1.55} />
    <pointLight ref={lampLight} position={[7.6, 2.1, -12.2]} color="#ffcf8a" intensity={0} distance={7} decay={1.6} />
    <fog attach="fog" args={["#a8dcec", 25, 206]} />
    <IslandLandscape reducedMotion={reducedMotion} pier={stargazing ? pier.frame : undefined} fireLit={fireLit} />
    <Village calm={reducedMotion} pet={pipPetKey} player={player} />
    <SeaLife calm={reducedMotion} />
    <Wayfinding />
    <CoastalLife player={player} motion={voyage.motion} aboard={voyage.aboard} calm={reducedMotion || paused} />
    <IslandDock />
    <group position={[BEACH_BOTTLE.x, islandHeight(BEACH_BOTTLE.x, BEACH_BOTTLE.z) + 0.18, BEACH_BOTTLE.z]} rotation={[0.1, 0.35, -1.12]}>
      <mesh>
        <cylinderGeometry args={[0.16, 0.16, 0.48, 16]} />
        <meshStandardMaterial color="#53b9b1" transparent opacity={0.55} roughness={0.18} />
      </mesh>
      <mesh rotation={[0, 0, 0.12]}>
        <cylinderGeometry args={[0.088, 0.088, 0.36, 12]} />
        <meshStandardMaterial color="#fff0bd" />
      </mesh>
      <mesh position-y={0.30}>
        <cylinderGeometry args={[0.075, 0.16, 0.12, 16]} />
        <meshStandardMaterial color="#61bcb1" />
      </mesh>
      <mesh position-y={0.40}>
        <cylinderGeometry args={[0.075, 0.075, 0.11, 16]} />
        <meshStandardMaterial color="#65c8b9" />
      </mesh>
      <mesh position-y={0.48}>
        <cylinderGeometry args={[0.064, 0.058, 0.09, 12]} />
        <meshStandardMaterial color="#ae7945" />
      </mesh>
    </group>
    {!stargazing && shot.phase === "cottage" && <HotspotMarkers nearest={nearest} reducedMotion={reducedMotion} indoors={inside} />}
    <IslandTraveller
      visibility={shot.phase === "cottage" ? undefined : () => travellerCoverage(player.current, camera.position, shot.timeline.current.progress)}
      initialPosition={teleport?.position ?? ARRIVAL_POSITION} autopilot={voyage.pilot} sailing={voyage.aboard ? voyage.motion : undefined}
      walkSpeed={voyage.aboard ? 10 : 3.7} runSpeed={voyage.aboard ? 16 : 6.4} enabled={!paused && !stargazing}
      seat={stargazing ? pier.frame : undefined}
      reducedMotion={reducedMotion} touchInput={touch} transformDirection={transformDirection}
      resolveMovement={resolve} onMove={moved} onStatus={onTravellerStatus} teleport={teleport} />
    <SailingBoat {...voyage} paused={paused} player={player} reducedMotion={reducedMotion} />
    <FollowCamera voyage={voyage} paused={stargazing || paused} player={player} doorOpen={doorOpen} view={view} lookSpeed={lookSpeed} reducedMotion={reducedMotion} />
    <SeaEncounters player={player} calm={reducedMotion} paused={paused || stargazing} aboard={voyage.aboard} cruising={voyage.cruising} />
    {(furniture || shot.phase !== "cottage") && <Eyepiece shot={shot} />}
    {furniture && <CabinFurniture />}
    <IslandCottage view={inside ? "play-inside" : "play"} player={player} doorOpen={doorOpen} reducedMotion={reducedMotion} renderInterior={furniture || inside} fireLit={fireLit} />
  </>;
}

function clearStick(input: RefObject<MovementInput>, pointer: RefObject<number | null>, knob: RefObject<HTMLSpanElement | null>) {
  pointer.current = null;
  input.current.x = input.current.z = 0;
  if (knob.current) knob.current.style.transform = "";
}

function TouchJoystick({ input }: { input: RefObject<MovementInput> }) {
  const pad = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLSpanElement>(null);
  const pointer = useRef<number | null>(null);
  const origin = useRef({ x: 0, z: 0, radius: 32 });
  const update = (event: PointerEvent<HTMLDivElement>) => {
    const { radius } = origin.current;
    const x = event.clientX - origin.current.x, z = event.clientY - origin.current.z;
    const length = Math.hypot(x, z);
    const factor = length > radius ? radius / length : 1;
    const amount = stickAmount(length / radius) / Math.max(1, length);
    input.current.x = x * amount;
    input.current.z = z * amount;
    if (knob.current) knob.current.style.transform = `translate(${x * factor}px, ${z * factor}px)`;
  };
  useEffect(() => {
    const reset = () => clearStick(input, pointer, knob);
    window.addEventListener("blur", reset);
    document.addEventListener("visibilitychange", reset);
    return () => {
      window.removeEventListener("blur", reset);
      document.removeEventListener("visibilitychange", reset);
    };
  }, [input]);
  const end = (event: PointerEvent<HTMLDivElement>) => {
    if (pointer.current === event.pointerId) clearStick(input, pointer, knob);
  };
  return <div ref={pad} className={styles.joystick} aria-hidden="true"
    onPointerDown={(event) => {
      if (pointer.current !== null) return;
      event.preventDefault();
      focusCanvas();
      const rect = event.currentTarget.getBoundingClientRect();
      // A thumb rarely lands on the exact centre. Let it settle before steering.
      const x = rect.left + rect.width * .5, z = rect.top + rect.height * .5;
      const startInKnob = Math.hypot(event.clientX - x, event.clientY - z) < rect.width * .23;
      origin.current = { x: startInKnob ? event.clientX : x, z: startInKnob ? event.clientY : z, radius: rect.width * .34 };
      pointer.current = event.pointerId;
      event.currentTarget.setPointerCapture(event.pointerId);
      update(event);
    }}
    onPointerMove={(event) => { if (pointer.current === event.pointerId) update(event); }}
    onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
    <span ref={knob} />
  </div>;
}

const TelescopeSky = dynamic(() => import("../telescope/TelescopeSky"), {
  ssr: false,
  loading: () => null,
});

const HOTSPOT_COUNT = DISCOVERABLE.length;
const ARRIVAL_POSITION: [number, number, number] = [
  DOCK_ENTRY.x,
  groundHeightAt(DOCK_ENTRY.x, DOCK_ENTRY.z),
  DOCK_ENTRY.z,
];
function focusCanvas() {
  document.querySelector<HTMLElement>("[data-island-controls]")?.focus({ preventScroll: true });
}
const ARRIVAL_VIEW: PlayerView = { x: DOCK_ENTRY.x, z: DOCK_ENTRY.z, yaw: 0 };

export default function IslandWorld({ entry, onEntered, reducedMotion: deviceReducedMotion, visible, onBack }: {
  onEntered: (ready: boolean) => void;
  entry: "sail" | "tour" | "walk";
  reducedMotion: boolean;
  visible: boolean;
  onBack: () => void;
}) {
  const initial = entry === "walk" ? ARRIVAL_POSITION : STRAIT;
  const player = useRef(new THREE.Vector3(...initial));
  const promptButton = useRef<HTMLButtonElement>(null);
  const view = useRef<PlayerView>({ ...ARRIVAL_VIEW });
  const touch = useRef<MovementInput>({ x: 0, z: 0 });
  const [save, setSave] = useState<WorldSave>(DEFAULT_SAVE);
  const saveRef = useRef(save);
  const [ready, setReady] = useState(false);
  const [doorOpen, setDoorOpen] = useState(false);
  const [nearDoor, setNearDoor] = useState(false);
  const [indoors, setIndoors] = useState(false);
  const [port, setPort] = useState(HOME);
  const [aboard, setAboard] = useState(entry !== "walk");
  const motion = useRef<SailMotion>({ heading: Math.PI, speed: 0, heave: 0, roll: 0, pitch: 0 });
  const [cruising, setCruising] = useState(entry === "tour");
  const ride = useRef<Cruise | null>(entry === "tour" ? { next: 0 } : null);
  const [spot, setSpot] = useState({ x: initial[0], z: initial[2] });
  const [furniture, setFurniture] = useState(false);
  const [traveller, setTraveller] = useState<TravellerStatus>({ state: "loading" });
  useEffect(() => {
    if (traveller.state !== "loading") onEntered(true);
  }, [traveller.state, onEntered]);
  const [toast, setToast] = useState("");
  const [panelId, setPanelId] = useState<PanelId | null>(null);
  const [dialog, setDialog] = useState<"map" | "settings" | null>(null);
  const [scopePhase, setScopePhase] = useState<ScopePhase>("cottage");
  const timeline = useRef<ScopeTimeline>({ progress: 0, ready: false, diameter: 0 });
  const skyOpen = scopePhase !== "cottage";
  const [mapHere, setMapHere] = useState<PlayerView>({ ...ARRIVAL_VIEW });
  const [hotspot, setHotspot] = useState<Hotspot | null>(null);
  const [petTarget, setPetTarget] = useState<PetTarget | null>(null);
  const [pipPetKey, setPipPetKey] = useState(0);
  const [lampOn, setLampOn] = useState(false);
  const [fireLit, setFireLit] = useState(true);
  const [pierPhase, setPierPhase] = useState<PierPhase>("walking");
  const pier = useRef(pierFrame());
  const stargazing = pierPhase !== "walking";
  const standButton = useRef<HTMLButtonElement>(null);
  const [hint, setHint] = useState(false);
  const [teleport, setTeleport] = useState<{ key: number; position: [number, number, number] } | null>({ key: 1, position: initial });
  useEffect(() => {
    if (hotspot?.id !== "telescope") return;
    preload(DEEP_FIELD, { as: "image" });
    void import("../telescope/TelescopeSky").catch((error: unknown) => {
      console.error("Could not preload the telescope:", error);
    });
  }, [hotspot?.id]);
  useEffect(() => {
    if (pierPhase === "watching") standButton.current?.focus({ preventScroll: true });
    else if (pierPhase === "walking") document.querySelector<HTMLElement>("[data-island-controls]")?.focus({ preventScroll: true });
  }, [teleport, pierPhase]);
  const [fading, setFading] = useState(false);
  const touchDevice = useSyncExternalStore(subscribePointer, coarsePointer, () => false);
  const music = useSyncExternalStore(subscribeMusic, getMusicState, () => "off" as const);
  const near = useRef(false);
  const nearest = useRef<string | null>(null);
  const hasFurniture = useRef(false);
  const hintSeen = useRef(true);
  const spotKey = useRef("");
  const timers = useRef<number[]>([]);
  const toastTimer = useRef<number | undefined>(undefined);
  const travelKey = useRef(1);

  const settings = save.settings;
  // Launch the cover's sailing routes in daylight. Keep automatic sunsets out of the saved preferences.
  const [cycleNight, setCycleNight] = useState<boolean | null>(entry === "walk" ? null : false);
  const nightOn = cycleNight ?? (settings.timeOfDay === "night");
  const reducedMotion = settings.motion === "system" ? deviceReducedMotion : settings.motion === "calm";
  const modalOpen = panelId !== null || dialog !== null || skyOpen;
  const wasModalOpen = useRef(false);
  useEffect(() => {
    // The HUD unmounts while a dialog is open. If its opener disappeared,
    // restore keyboard control after the dialog releases the rest of the page.
    if (!modalOpen && wasModalOpen.current && document.activeElement === document.body) {
      document.querySelector<HTMLElement>("[data-island-controls]")?.focus({ preventScroll: true });
    }
    wasModalOpen.current = modalOpen;
  }, [modalOpen]);
  // The saved game is read once after mounting; this component only ever renders in the browser.
  useEffect(() => {
    const loaded = loadSave();
    const firstVisit = !loaded.settingsIntroSeen;
    const initialSave = firstVisit ? { ...loaded, settingsIntroSeen: true } : loaded;
    saveRef.current = initialSave;
    hintSeen.current = loaded.hintSeen;
    /* eslint-disable react-hooks/set-state-in-effect */
    setSave(initialSave);
    setHint(entry !== "tour" && (!loaded.hintSeen || entry !== "walk"));

    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [entry]);
  useEffect(() => {
    if (!ready) return;
    saveRef.current = save;
    persistSave(save);
  }, [save, ready]);
  useEffect(() => () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    window.clearTimeout(toastTimer.current);
  }, []);

  const announce = useCallback((text: string) => {
    setToast(text);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), HUD_MESSAGE_MS);
  }, []);
  const update = useCallback((patch: (current: WorldSave) => WorldSave) => {
    const next = patch(saveRef.current);
    saveRef.current = next;
    setSave(next);
  }, []);
  const changeSettings = useCallback((patch: Partial<WorldSettings>) => {
    update((current) => ({ ...current, settings: { ...current.settings, ...patch } }));
  }, [update]);
  const discover = useCallback((id: HotspotId) => {
    const { save: next, isNew } = recordDiscovery(saveRef.current, id);
    if (!isNew) return;
    playCue("discover");
    update(() => next);
    announce(next.discovered.length === HOTSPOT_COUNT
      ? "You found every stop, from the beach to the stars."
      : `Discovered: ${HOTSPOT_LABELS[id].name} (${next.discovered.length} of ${HOTSPOT_COUNT})`);
  }, [announce, update]);

  const onPlayerMove = useCallback((position: THREE.Vector3) => {
    const pierHere = boardingPort(position);
    if (pierHere && pierHere !== port) setPort(pierHere);
    const nextNear = Math.hypot(position.x - COTTAGE_DOOR.x, position.z - COTTAGE_DOOR.z) < 2.4;
    if (nextNear !== near.current) { near.current = nextNear; setNearDoor(nextNear); }
    const showFurniture = Math.abs(position.x) < (hasFurniture.current ? 22 : 20)
      && Math.abs(position.z + 8) < (hasFurniture.current ? 39 : 36);
    if (showFurniture !== hasFurniture.current) { hasFurniture.current = showFurniture; setFurniture(showFurniture); }
    const nextInside = insideCottage(position);
    setIndoors((current) => (current === nextInside ? current : nextInside));
    setPetTarget(petTargetAt(position, nextInside));
    const next = nearestHotspot(position, hotspotsFor(nextInside));
    if ((next?.id ?? null) !== nearest.current) {
      nearest.current = next?.id ?? null;
      setHotspot(next);
    }
    // A coarse position for the "Next" suggestion, refreshed only when you cross into a new 2 m square.
    const key = `${Math.round(position.x / 2)}:${Math.round(position.z / 2)}:${boardingPort(position)?.id}:${landingPort(position)?.id}:${landmarkAt(position)?.id}`;
    if (key !== spotKey.current) { spotKey.current = key; setSpot({ x: position.x, z: position.z }); }
    if (!hintSeen.current && Math.hypot(position.x - initial[0], position.z - initial[2]) > 5) {
      hintSeen.current = true;
      setHint(false);
      update((current) => ({ ...current, hintSeen: true }));
    }
  }, [update, initial, port]);
  const toggleDoor = useCallback(() => {
    if (!near.current) { announce("Walk up to the front door first."); return; }
    if (doorOpen && Math.abs(player.current.x) < 1.2 && Math.abs(player.current.z - COTTAGE_DOOR.z) < 0.85) {
      announce("Step clear of the doorway before closing it.");
      return;
    }
    playCue("door");
    setDoorOpen((open) => !open);
  }, [announce, doorOpen]);
  const embark = useCallback((at: Port, sailing: boolean) => {
    if (fading) return;
    const arrive = () => {
      setFading(false);
      const p = sailing ? at.boat : at.land;
      touch.current.x = touch.current.z = 0;
      motion.current.heading = at.yaw;
      motion.current.speed = 0;
      setPort(at);
      setAboard(sailing);
      setTeleport({ key: ++travelKey.current, position: [p.x, sailing ? BOAT_DECK : groundHeightAt(p.x, p.z), p.z] });
      playCue("travel");
      announce(sailing
        ? touchDevice ? "Steer with the pad. Sail to a lit jetty to land." : "WASD to sail · Shift for speed · E to land at a lit jetty"
        : at.name);
    };
    ride.current = null;
    setCruising(false);
    focusCanvas();
    if (reducedMotion) arrive();
    else {
      setFading(true);
      timers.current.push(window.setTimeout(arrive, 260));
    }
  }, [announce, touchDevice, fading, reducedMotion]);
  const toggleRide = () => {
    focusCanvas();
    if (ride.current) {
      ride.current = null;
      setCruising(false);
      announce("You have the helm.");
      return;
    }
    if (fading) return;
    const next = aboard ? joinPassage(player.current) : null;
    if (next === null) {
      const launch = () => {
        setFading(false);
        motion.current.heading = Math.PI;
        setAboard(true);
        setPort(HOME);
        setTeleport({ key: ++travelKey.current, position: STRAIT });
      };
      if (reducedMotion) launch();
      else {
        setFading(true);
        timers.current.push(window.setTimeout(launch, 260));
      }
    }
    ride.current = { next: next ?? 0 };
    setCruising(true);
    announce("Cruising to the cottage. Steer anytime to take over.");
  };
  const pilot = (at: THREE.Vector3, dt: number, steering: boolean) => {
    if (!ride.current || !dt || fading) return null;
    if (steering) { toggleRide(); return null; }
    const p = cruiseStep(ride.current, at, dt);
    if (!p) embark(HOME, false);
    return p;
  };
  const interact = useCallback(() => {
    if (modalOpen || stargazing || fading) return;
    const dock = aboard ? landingPort(player.current) : boardingPort(player.current);
    if (dock && !hotspot) {
      if (traveller.state === "ready") embark(dock, !aboard);
      return;
    }
    if (aboard) return;
    const card = landmarkAt(player.current);
    if (card) {
      playCue("travel");
      setPanelId(card.panel);
      discover(card.panel);
      return;
    }
    if (petTarget) {
      setPipPetKey((key) => key + 1);
      if (getMusicState() === "on") void playPipChirp().catch(() => announce("Pip's chirp could not play. Check your browser audio settings."));
      announce("Pip chirps happily.");
      return;
    }
    if (hotspot) {
      if (hotspot.id === "lamp") {
        setLampOn((on) => !on);
        discover("lamp");
      } else if (hotspot.id === "firepit") {
        setFireLit((lit) => !lit);
        discover("firepit");
      } else if (hotspot.id === "pier-rock") {
        if (traveller.state !== "ready") { announce("The traveller needs to finish loading before you can sit."); return; }
        pier.current.progress = 0;
        touch.current.x = touch.current.z = 0;
        setPierPhase("entering");
        discover("pier-rock");
      } else if (hotspot.id === "telescope") {
        timeline.current = { progress: reducedMotion ? 1 : 0, ready: false, diameter: 0 };
        setScopePhase(reducedMotion ? "sky" : "entering");
        discover("telescope");
      } else {
        setPanelId(hotspot.id);
        discover(hotspot.id);
      }
      return;
    }
    if (nearDoor && (!doorOpen || indoors)) toggleDoor();
  }, [modalOpen, stargazing, fading, aboard, embark, reducedMotion, petTarget, hotspot, traveller.state, nearDoor, doorOpen, indoors, toggleDoor, discover, announce]);
  const standUp = useCallback(() => setPierPhase("leaving"), []);
  const finishPier = useCallback((phase: "walking" | "watching") => {
    setPierPhase(phase);
    if (phase === "walking") announce("Back on the pier.");
  }, [announce]);
  const openMap = useCallback(() => {
    setMapHere({ ...view.current });
    setDialog("map");
  }, []);
  const travelTo = useCallback((place: Place) => {
    setDialog(null);
    setPanelId(null);
    playCue("travel");
    const jump = () => {
      ride.current = null;
      setCruising(false);
      setAboard(false);
      setPort(place.port ?? HOME);
      if (place.zone === "inside") setDoorOpen(true);
      travelKey.current += 1;
      setTeleport({ key: travelKey.current, position: [place.x, groundHeightAt(place.x, place.z), place.z] });
      setFading(false);
      announce(place.label);
    };
    if (reducedMotion) { jump(); return; }
    setFading(true);
    timers.current.push(window.setTimeout(jump, 260));
  }, [announce, reducedMotion]);
  const resetProgress = useCallback(() => {
    update((current) => ({ ...current, discovered: [] }));
    announce("Island checklist cleared. The beach and cottage are ready to explore again.");
  }, [announce, update]);
  const toggleMusic = useCallback(() => { void setMusic(music !== "on").catch(() => announce("Music could not start. Please try again.")); }, [announce, music]);

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      const target = event.target;
      if (fading || event.defaultPrevented || event.isComposing || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (stargazing) {
        if (key === "e" || key === "escape") { event.preventDefault(); standUp(); }
        return;
      }
      if (!(target instanceof Element && target.closest("[data-island-controls]"))) return;
      if (key === "e") interact();
      else if (key === "m" && !panelId && !skyOpen && dialog !== "settings") {
        if (dialog === "map") setDialog(null);
        else openMap();
      } else if (key === "escape" && !panelId && !dialog && !skyOpen) {
        // Avoid sending the opening Escape to the newly mounted native dialog.
        event.preventDefault();
        setDialog("settings");
      }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [fading, interact, openMap, panelId, dialog, skyOpen, stargazing, standUp]);
  useEffect(() => {
    if (visible && !modalOpen) return;
    touch.current.x = 0;
    touch.current.z = 0;
  }, [visible, modalOpen]);

  useEffect(() => {
    if (!visible || modalOpen || stargazing || !ready || reducedMotion) return;
    const timer = window.setTimeout(() => setCycleNight(!nightOn), nightOn ? 56000 : 68000);
    return () => window.clearTimeout(timer);
  }, [nightOn, ready, visible, modalOpen, stargazing, reducedMotion]);

  const offshore = aboard || Math.abs(spot.x) > 21 || spot.z < -19;
  const landmark = !aboard ? landmarkAt(spot) : undefined;
  const berth = aboard ? landingPort(spot) : boardingPort(spot);
  const boatAction = !hotspot && berth && traveller.state === "ready"
    ? aboard ? `Land at ${berth.name}` : "Board boat" : null;
  const objective = aboard ? boundaryHint(spot) : offshore ? "Follow the gold paths or use the map to visit a landmark." : objectiveFor({ indoors, nearDoor, doorOpen, discovered: save.discovered, position: spot });
  const prompt = boatAction || (landmark ? `Visit ${landmark.title}` : petTarget
    ? "Say hello to Pip"
    : hotspot
      ? hotspot.id === "lamp" ? (lampOn ? "Switch the lamp off" : "Switch the lamp on")
        : hotspot.id === "firepit" && fireLit ? "Put out the firepit" : hotspot.prompt
      : nearDoor && (!doorOpen || indoors) ? (doorOpen ? "Close the front door" : "Open the front door") : null);
  return <>
    {ready && <Canvas data-island-controls="" role="img" aria-label={aboard ? "Sailing. Steer with WASD, arrows or the touch pad. Land at lit piers." : stargazing ? "Night sky over the pier." : touchDevice ? "Drift. Use the left pad to walk and drag the scene to look around." : "Drift. Walk with WASD or the arrow keys. Drag to look around. Press M for the map."} tabIndex={stargazing ? -1 : 0}
      onCreated={({ gl }) => gl.domElement.closest<HTMLElement>("[data-island-controls]")?.focus({ preventScroll: true })}
      shadows={settings.quality === "light" ? false : "percentage"}
      dpr={QUALITY_DPR[settings.quality]} frameloop={visible && scopePhase !== "sky" ? "always" : "never"} camera={{ fov: 50, near: 0.1, far: 400 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}>
      <RenderBudget quality={settings.quality} />
      <WorldScene voyage={{ aboard, port, motion, cruising, pilot }} shot={{ phase: scopePhase, timeline, finish: setScopePhase }} reducedMotion={reducedMotion} doorOpen={doorOpen} player={player} view={view} lookSpeed={LOOK_SPEED[settings.look]}
        teleport={teleport} touch={touch} onPlayerMove={onPlayerMove} onTravellerStatus={setTraveller}
        furniture={furniture} paused={modalOpen || fading} nearest={nearest} nightOn={nightOn} lampOn={lampOn} fireLit={fireLit} pier={{ phase: pierPhase, frame: pier, finish: finishPier }} pipPetKey={pipPetKey} />
      {prompt && !modalOpen && !stargazing && !touchDevice && <PromptAnchor
        button={promptButton}
        hotspot={petTarget ? null : hotspot}
        targetPosition={boatAction && berth ? [berth.boat.x * .78 + berth.land.x * .22, 1.38, berth.boat.z * .84 + berth.land.z * .16]
          : landmark ? [landmark.x, landmark.y + 3.16, landmark.z] : petTarget ? [PIP_PERCH.x, islandHeight(PIP_PERCH.x, PIP_PERCH.z) + 1.2, PIP_PERCH.z] : undefined}
        player={player}
      />}
    </Canvas>}
    {stargazing && <section className={hud.gaze} inert={pierPhase !== "watching"} data-calm={reducedMotion} aria-labelledby="pier-gaze-title">
      <h2 id="pier-gaze-title">Stargazing</h2>
      <div className={hud.gazeActions}>
        <button type="button" className={hud.chip} onClick={toggleMusic} aria-label="Stargazing sound" aria-pressed={music === "on"}>
          {music === "on" ? <Volume2 /> : <VolumeX />}{music === "on" ? "Mute" : "Play sound"}
        </button>
        <button ref={standButton} type="button" className={hud.chip} onClick={standUp}><Footprints />Stand up</button>
      </div>
    </section>}
    {!stargazing && <div className={modalOpen ? hud.behindDialog : undefined}>
      <TouchJoystick input={touch} />
      {!modalOpen && <WorldHud offshore={offshore} player={view} indoors={indoors} discovered={save.discovered} objective={prompt ? null : objective} toast={toast} showHint={hint && !prompt}
        nightOn={nightOn} onToggleNight={() => {
          setCycleNight(null);
          changeSettings({ timeOfDay: nightOn ? "day" : "night" });
          document.querySelector<HTMLElement>("[data-island-controls]")?.focus({ preventScroll: true });
        }}
        touch={touchDevice} onOpenMap={openMap} onOpenSettings={() => setDialog("settings")} assetStatus={traveller.state !== "ready" ? <div className={styles.assetStatus} role={traveller.state === "error" ? "alert" : "status"}>
          {traveller.state === "loading" && "Loading the traveller..."}
          {traveller.state === "error" && `The traveller could not load: ${traveller.error.message}`}
        </div> : null} />}
      {!modalOpen && !indoors && <div className={hud.voyage}>
        <Button size="sm" variant={cruising ? "primary" : "secondary"} aria-pressed={cruising} onClick={toggleRide}>
          {cruising ? <Hand size={16} /> : <Route size={16} />} {cruising ? "Take the helm" : "Auto ride"}
        </Button>
        {offshore && !(aboard && berth === HOME) && <Button size="sm" variant="secondary" onClick={() => embark(HOME, false)}><Anchor size={16} /> Cottage pier</Button>}
      </div>}
      {prompt && !modalOpen && <button key={touchDevice ? "touch" : "projected"} ref={promptButton} type="button" aria-keyshortcuts="E" className={touchDevice ? styles.touchPrompt : styles.prompt} onClick={() => {
        document.querySelector<HTMLElement>("[data-island-controls]")?.focus({ preventScroll: true });
        interact();
      }}>
        {!touchDevice && <kbd aria-hidden="true">E</kbd>}
        {prompt}
      </button>}
    </div>}
    <div className={hud.fade} data-on={fading ? "true" : "false"} aria-hidden="true" />
    {skyOpen && <TelescopeSky timeline={timeline} active={scopePhase === "sky"} found={save.constellations} reducedMotion={reducedMotion}
      onClose={() => {
        if (reducedMotion) setScopePhase("cottage");
        else setScopePhase("leaving");
      }}
      onFound={(id) => update((current) => recordConstellation(current, id))} />}
    {panelId && <HousePanel content={panelContent(panelId)} onClose={() => setPanelId(null)} />}
    {dialog === "map" && <WorldMapDialog offshore={offshore} here={mapHere} indoors={indoors} discovered={save.discovered} onTravel={travelTo} onClose={() => setDialog(null)} />}
    {dialog === "settings" && <SettingsDialog settings={settings} onChange={changeSettings} music={music} onToggleMusic={toggleMusic}
      discoveredCount={save.discovered.length} onReset={resetProgress} onBackToDock={onBack} touch={touchDevice} onClose={() => setDialog(null)} />}
  </>;
}
