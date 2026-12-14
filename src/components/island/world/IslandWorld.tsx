"use client";

import { MODEL } from "@/lib/island/assets";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type PointerEvent, type RefObject } from "react";
import { Footprints, Volume2, VolumeX } from "lucide-react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { cameraDistanceBeforeWall, COTTAGE_DOOR, groundHeightAt, insideCottage, resolveIslandMovement } from "@/lib/island/world/island-collision";
import { BEACH_BOTTLE, DOCK, DOCK_ENTRY, PIER_ROCK, PIP_PERCH, islandHeight, WATER_LEVEL } from "@/lib/island/world/island-layout";
import { hotspotsFor, nearestHotspot, type Hotspot, type HotspotId, type PanelId } from "@/lib/island/house/house-layout";
import { panelContent } from "@/lib/island/house/house-content";
import { night } from "@/lib/island/world/night";
import { getMusicState, playPipChirp, setMusic, subscribeMusic } from "@/lib/island/game/audio";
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
import { IslandCottage } from "../house/IslandCottage";
import { Crabs, Fish, Gulls, PipPerch, Turtles, WaterCreatures } from "./IslandCreatures";
import { IslandDock } from "./IslandDock";
import { IslandFlora } from "./IslandFlora";
import { IslandLandscape } from "./IslandLandscape";
import { IslandSceneAssets } from "./IslandSceneAssets";
import { IslandTraveller, type TravellerMove, type TravellerStatus } from "../player/IslandTraveller";
import styles from "../island.module.css";

type MovementInput = { x: number; z: number };

const coarsePointer = () => window.matchMedia("(pointer: coarse)").matches;
function subscribePointer(change: () => void) {
  const media = window.matchMedia("(pointer: coarse)");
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

function FollowCamera({ player, doorOpen, view, lookSpeed, mouseLook, lockAllowed, onDragLook, stargazing, reducedMotion }: {
  player: RefObject<THREE.Vector3>;
  /** Desktop: moving the mouse turns the camera while the pointer is captured. Otherwise dragging turns it. */
  mouseLook: boolean;
  onDragLook: () => void;
  lockAllowed: RefObject<boolean>;
  doorOpen: boolean;
  view: RefObject<PlayerView>;
  lookSpeed: number;
  stargazing: boolean;
  reducedMotion: boolean;
}) {
  const { camera, gl } = useThree();
  const orbitCamera = useMemo(() => camera.clone(), [camera]);
  const controls = useRef<OrbitControls | null>(null);
  const lastPlayer = useRef(new THREE.Vector3(0, 0.08, 14));
  const open = useRef(doorOpen);
  const turn = useRef({ x: 0, y: 0 });
  const gazeBlend = useRef(0);
  const gazeOrbit = useMemo(() => new THREE.Spherical(), []);
  const gazeOffset = useMemo(() => new THREE.Vector3(), []);
  const gazeTarget = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => { open.current = doorOpen; }, [doorOpen]);
  useEffect(() => {
    const instance = new OrbitControls(orbitCamera, gl.domElement);
    instance.enableDamping = true;
    instance.enablePan = false;
    instance.minDistance = 0.3;
    instance.maxDistance = 16;
    instance.target.copy(player.current);
    instance.target.y += 1.35;
    orbitCamera.position.set(0, .51, 1).setLength(instance.maxDistance).add(instance.target);
    lastPlayer.current.copy(player.current);
    instance.maxPolarAngle = Math.PI * .61;
    instance.enableRotate = !mouseLook;
    controls.current = instance;
    instance.update();
    const element = gl.domElement;
    const pendingTurn = turn.current;
    const enableDrag = () => {
      instance.enableRotate = true;
      onDragLook();
    };
    const capture = () => {
      element.closest<HTMLElement>("[data-island-controls]")?.focus({ preventScroll: true });
      if (!instance.enableRotate && lockAllowed.current && document.pointerLockElement !== element) {
        if (element.requestPointerLock) element.requestPointerLock()?.catch(enableDrag);
        else enableDrag();
      }
    };
    const move = (event: MouseEvent) => {
      if (document.pointerLockElement !== element || !lockAllowed.current) return;
      pendingTurn.x += event.movementX;
      pendingTurn.y += event.movementY;
    };
    const clearTurn = () => {
      if (document.pointerLockElement !== element || document.hidden) {
        pendingTurn.x = 0;
        pendingTurn.y = 0;
      }
    };
    // OrbitControls calls setPointerCapture on every press, which throws while the mouse is locked; look is handled by us here.
    const blockOrbitPress =     (event: Event) => {
      if (!instance.enableRotate && event.target === element) event.stopPropagation();
    };
    window.addEventListener("pointerdown", blockOrbitPress, true);
    element.addEventListener("click", capture);
    document.addEventListener("pointerlockerror", enableDrag);
    document.addEventListener("mousemove", move);
    document.addEventListener("pointerlockchange", clearTurn);
    document.addEventListener("visibilitychange", clearTurn);
    return () => {
      window.removeEventListener("pointerdown", blockOrbitPress, true);
      element.removeEventListener("click", capture);
      document.removeEventListener("pointerlockerror", enableDrag);
      document.removeEventListener("mousemove", move);
      document.removeEventListener("pointerlockchange", clearTurn);
      document.removeEventListener("visibilitychange", clearTurn);
      pendingTurn.x = 0;
      pendingTurn.y = 0;
      if (document.pointerLockElement === element) document.exitPointerLock();
      instance.dispose();
      controls.current = null;
    };
  }, [orbitCamera, gl, mouseLook, lockAllowed, onDragLook, player]);
  useFrame((_, delta) => {
    const instance = controls.current;
    if (!instance) return;
    instance.enabled = !stargazing;
    if (stargazing) { turn.current.x = 0; turn.current.y = 0; }
    instance.rotateSpeed = lookSpeed;
    const indoors = insideCottage(player.current);
    const movement = player.current.clone().sub(lastPlayer.current);
    orbitCamera.position.add(movement);
    instance.target.copy(player.current).add(new THREE.Vector3(0, 1.35, 0));
    if (turn.current.x !== 0 || turn.current.y !== 0) {
      // Free look: the mouse swings the camera around the traveller and tilts it up and down.
      const spherical = new THREE.Spherical().setFromVector3(orbitCamera.position.clone().sub(instance.target));
      const x = cameraLookStep(turn.current.x, delta, reducedMotion);
      const y = cameraLookStep(turn.current.y, delta, reducedMotion);
      spherical.theta -= x * 0.0026 * lookSpeed;
      const phi = spherical.phi - y * 0.0026 * lookSpeed;
      spherical.phi = THREE.MathUtils.clamp(phi, 0.35, instance.maxPolarAngle);
      orbitCamera.position.copy(instance.target).add(new THREE.Vector3().setFromSpherical(spherical));
      turn.current.x -= x;
      turn.current.y = spherical.phi === phi ? turn.current.y - y : 0;
    }
    instance.update();
    if (indoors) {
      camera.position.copy(orbitCamera.position);
      camera.position.y = Math.max(camera.position.y, player.current.y + .5);
    } else {
      const offset = orbitCamera.position.clone().sub(instance.target);
      const allowed = cameraDistanceBeforeWall(instance.target, orbitCamera.position, open.current);
      camera.position.copy(instance.target).add(offset.setLength(allowed));
      // Keep the camera above rolling ground, the pier ramp and the sea surface.
      const floor = Math.max(groundHeightAt(camera.position.x, camera.position.z), WATER_LEVEL) + 0.5;
      if (camera.position.y < floor) camera.position.y = floor;
    }
    const goal = stargazing ? 1 : 0;
    const blend = reducedMotion ? goal : THREE.MathUtils.damp(gazeBlend.current, goal, 2.4, Math.min(delta, .05));
    gazeBlend.current = Math.abs(blend - goal) < .001 ? goal : blend;
    gazeTarget.copy(instance.target);
    if (gazeBlend.current > 0) {
      // Orbit around the traveller rather than cutting through them on the way to the ocean view.
      const t = gazeBlend.current;
      gazeOrbit.setFromVector3(gazeOffset.copy(camera.position).sub(instance.target));
      const bearing = -Math.PI + .10;
      const turnToSea = Math.atan2(Math.sin(bearing - gazeOrbit.theta), Math.cos(bearing - gazeOrbit.theta));
      gazeOrbit.theta += turnToSea * t;
      gazeOrbit.phi = THREE.MathUtils.lerp(gazeOrbit.phi, 1.66, t);
      gazeOrbit.radius = THREE.MathUtils.lerp(gazeOrbit.radius, 5.8, t);
      camera.position.copy(gazeOffset.setFromSpherical(gazeOrbit)).add(instance.target);
      gazeTarget.addScaledVector(gazeOffset.set(-.6, 1.95, 12), t);
    }
    if (camera instanceof THREE.PerspectiveCamera) {
      const fov = 50 - 12 * gazeBlend.current;
      if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    }
    camera.lookAt(gazeTarget);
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

function WorldScene({ reducedMotion, doorOpen, player, view, lookSpeed, mouseLook, lockAllowed, onDragLook, teleport, touch, onPlayerMove, onTravellerStatus, onAssetStatus, furniture, paused, nearest, nightOn, lampOn, fireLit, stargazing, pipPetKey }: {
  reducedMotion: boolean;
  doorOpen: boolean;
  player: RefObject<THREE.Vector3>;
  view: RefObject<PlayerView>;
  lookSpeed: number;
  mouseLook: boolean;
  onDragLook: () => void;
  lockAllowed: RefObject<boolean>;
  teleport: { key: number; position: [number, number, number] } | null;
  touch: RefObject<MovementInput>;
  onPlayerMove: (position: THREE.Vector3) => void;
  onTravellerStatus: (status: TravellerStatus) => void;
  onAssetStatus: (file: string, label: string, failed: boolean) => void;
  furniture: boolean;
  paused: boolean;
  nearest: RefObject<string | null>;
  nightOn: boolean;
  lampOn: boolean;
  fireLit: boolean;
  stargazing: boolean;
  pipPetKey: number;
}) {
  const camera = useThree((state) => state.camera);
  const renderer = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const [inside, setInside] = useState(false);
  const insideRef = useRef(false);
  const hemisphere = useRef<THREE.HemisphereLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const lampLight = useRef<THREE.PointLight>(null);
  const day = useMemo(() => ({ fog: new THREE.Color("#a8dcec"), sun: new THREE.Color("#fff0cf"), sky: new THREE.Color("#e4f7ff") }), []);
  const dusk = useMemo(() => ({ fog: new THREE.Color("#263d65"), sun: new THREE.Color("#adcaff"), sky: new THREE.Color("#9bbbe9") }), []);
  const blended = useMemo(() => new THREE.Color(), []);
  const initialNight = useRef(nightOn);
  useLayoutEffect(() => { night.value = initialNight.current ? 1 : 0; }, []);
  useFrame((_, delta) => {
    night.value = reducedMotion ? (nightOn ? 1 : 0) : THREE.MathUtils.damp(night.value, nightOn ? 1 : 0, 2.5, Math.min(delta, 0.05));
    const level = night.value;
    if (hemisphere.current) {
      hemisphere.current.intensity = THREE.MathUtils.lerp(0.95, 0.85, level);
      hemisphere.current.color.copy(blended.copy(day.sky).lerp(dusk.sky, level));
    }
    if (sun.current) {
      sun.current.intensity = THREE.MathUtils.lerp(1.35, 0.55, level);
      sun.current.color.copy(blended.copy(day.sun).lerp(dusk.sun, level));
    }
    if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(blended.copy(day.fog).lerp(dusk.fog, level));
  });
  const resolve = useCallback(({ current, proposed }: TravellerMove) => ({
    position: resolveIslandMovement(current, proposed, doorOpen),
  }), [doorOpen]);
  const transformDirection = useCallback((direction: THREE.Vector3) => {
    const forward = camera.getWorldDirection(new THREE.Vector3());
    forward.y = 0;
    forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
    return right.multiplyScalar(direction.x).addScaledVector(forward, -direction.z);
  }, [camera]);
  const moved = (position: THREE.Vector3) => {
    player.current.copy(position);
    const nextInside = insideCottage(position);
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

  const assetStatus = useCallback((url: string, failed: boolean) => {
    onAssetStatus(url, url.split("/").pop() ?? url, failed);
  }, [onAssetStatus]);

  return <>
    <hemisphereLight ref={hemisphere} args={["#e4f7ff", "#88b4a0", 0.95]} />
    <directionalLight ref={sun} position={[15, 25, 12]} intensity={1.35} color="#fff0cf" />
    <pointLight ref={lampLight} position={[7.6, 2.1, -12.2]} color="#ffcf8a" intensity={lampOn ? 14 : 0} distance={7} decay={1.6} />
    <fog attach="fog" args={["#a8dcec", 95, 175]} />
    <IslandLandscape reducedMotion={reducedMotion} stargazing={stargazing} />
    <IslandFlora player={player} reducedMotion={reducedMotion} onStatus={assetStatus} />
    <Crabs player={player} reducedMotion={reducedMotion} onStatus={assetStatus} />
    <Fish reducedMotion={reducedMotion} onStatus={assetStatus} />
    <Turtles reducedMotion={reducedMotion} onStatus={assetStatus} />
    <WaterCreatures reducedMotion={reducedMotion} onStatus={assetStatus} />
    <PipPerch player={player} reducedMotion={reducedMotion} onStatus={assetStatus} petKey={pipPetKey} />
    <Gulls reducedMotion={reducedMotion} onStatus={assetStatus} />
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
    <IslandSceneAssets furniture={furniture} onStatus={onAssetStatus} />
    {!stargazing && <HotspotMarkers nearest={nearest} reducedMotion={reducedMotion} indoors={inside} />}
    <IslandTraveller modelUrl={MODEL.characters.traveller} targetHeight={1.8}
      initialPosition={ARRIVAL_POSITION} walkSpeed={3} runSpeed={5} enabled={!paused && !stargazing}
      action={stargazing ? { name: "sit", key: "pier-rock", yaw: 0 } : null}
      reducedMotion={reducedMotion} touchInput={touch} transformDirection={transformDirection}
      resolveMovement={resolve} onMove={moved} onStatus={onTravellerStatus} teleport={teleport} />
    <FollowCamera player={player} doorOpen={doorOpen} view={view} lookSpeed={lookSpeed} mouseLook={mouseLook} lockAllowed={lockAllowed} onDragLook={onDragLook} stargazing={stargazing} reducedMotion={reducedMotion} />
    <IslandCottage view={inside ? "play-inside" : "play"} player={player} doorOpen={doorOpen} reducedMotion={reducedMotion} renderInterior={furniture || inside} fireLit={fireLit} />
  </>;
}

function TouchJoystick({ input }: { input: RefObject<MovementInput> }) {
  const pad = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLSpanElement>(null);
  const pointer = useRef<number | null>(null);
  const update = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const radius = Math.min(bounds.width, bounds.height) * 0.32;
    const x = event.clientX - (bounds.left + bounds.width / 2);
    const z = event.clientY - (bounds.top + bounds.height / 2);
    const length = Math.hypot(x, z);
    const factor = length > radius ? radius / length : 1;
    input.current.x = x * factor / radius;
    input.current.z = z * factor / radius;
    if (knob.current) knob.current.style.transform = `translate(${x * factor}px, ${z * factor}px)`;
  };
  const end = (event: PointerEvent<HTMLDivElement>) => {
    if (pointer.current !== event.pointerId) return;
    pointer.current = null;
    input.current.x = 0;
    input.current.z = 0;
    if (knob.current) knob.current.style.transform = "";
  };
  return <div ref={pad} className={styles.joystick} aria-hidden="true"
    onPointerDown={(event) => {
      if (pointer.current !== null) return;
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
  loading: () => <div className={`${styles.sceneLoading} ${styles.telescopeLoading}`} role="status">Preparing the telescope...</div>,
});

const HOTSPOT_COUNT = DISCOVERABLE.length;
const ARRIVAL_POSITION: [number, number, number] = [
  DOCK_ENTRY.x,
  groundHeightAt(DOCK_ENTRY.x, DOCK_ENTRY.z),
  DOCK_ENTRY.z,
];
const ARRIVAL_VIEW: PlayerView = { x: DOCK_ENTRY.x, z: DOCK_ENTRY.z, yaw: 0 };

export default function IslandWorld({ reducedMotion: deviceReducedMotion, visible, onBack }: {
  reducedMotion: boolean;
  visible: boolean;
  onBack: () => void;
}) {
  const player = useRef(new THREE.Vector3(...ARRIVAL_POSITION));
  const promptButton = useRef<HTMLButtonElement>(null);
  const view = useRef<PlayerView>({ ...ARRIVAL_VIEW });
  const touch = useRef<MovementInput>({ x: 0, z: 0 });
  const [save, setSave] = useState<WorldSave>(DEFAULT_SAVE);
  const saveRef = useRef(save);
  const [ready, setReady] = useState(false);
  const [doorOpen, setDoorOpen] = useState(false);
  const [nearDoor, setNearDoor] = useState(false);
  const [indoors, setIndoors] = useState(false);
  const [spot, setSpot] = useState({ x: ARRIVAL_VIEW.x, z: ARRIVAL_VIEW.z });
  const [furniture, setFurniture] = useState(false);
  const [traveller, setTraveller] = useState<TravellerStatus>({ state: "loading" });
  const [failures, setFailures] = useState<Record<string, string>>({});
  const [toast, setToast] = useState("");
  const [panelId, setPanelId] = useState<PanelId | null>(null);
  const [dialog, setDialog] = useState<"map" | "settings" | null>(null);
  const [skyOpen, setSkyOpen] = useState(false);
  const [mapHere, setMapHere] = useState<PlayerView>({ ...ARRIVAL_VIEW });
  const [hotspot, setHotspot] = useState<Hotspot | null>(null);
  const [petTarget, setPetTarget] = useState<PetTarget | null>(null);
  const [pipPetKey, setPipPetKey] = useState(0);
  const [lampOn, setLampOn] = useState(false);
  const [fireLit, setFireLit] = useState(true);
  const [stargazing, setStargazing] = useState(false);
  const standingSpot = useRef(new THREE.Vector3());
  const temporaryMusic = useRef(false);
  const standButton = useRef<HTMLButtonElement>(null);
  const [hint, setHint] = useState(false);
  const [teleport, setTeleport] = useState<{ key: number; position: [number, number, number] } | null>(null);
  useEffect(() => {
    if (hotspot?.id !== "telescope") return;
    void import("../telescope/TelescopeSky").catch((error: unknown) => {
      console.error("Could not preload the telescope:", error);
    });
  }, [hotspot?.id]);
  useEffect(() => {
    if (stargazing) standButton.current?.focus({ preventScroll: true });
    else if (teleport) document.querySelector<HTMLElement>("[data-island-controls]")?.focus({ preventScroll: true });
  }, [teleport, stargazing]);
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
  const travelKey = useRef(0);

  const settings = save.settings;
  const nightOn = settings.timeOfDay === "night";
  const reducedMotion = settings.motion === "system" ? deviceReducedMotion : settings.motion === "calm";
  const modalOpen = panelId !== null || dialog !== null || skyOpen;
  // Mouse look captures the pointer; it is released whenever a panel, map or menu opens so they can be used.
  const lockAllowed = useRef(true);
  const [looking, setLooking] = useState(false);
  const [dragLook, setDragLook] = useState(false);
  const onDragLook = useCallback(() => setDragLook(true), []);
  useEffect(() => {
    lockAllowed.current = !modalOpen && !stargazing;
    if (!lockAllowed.current && document.pointerLockElement) document.exitPointerLock();
  }, [modalOpen, stargazing]);
  useEffect(() => {
    const change = () => setLooking(document.pointerLockElement !== null);
    document.addEventListener("pointerlockchange", change);
    return () => document.removeEventListener("pointerlockchange", change);
  }, []);

  // The saved game is read once after mounting; this component only ever renders in the browser.
  useEffect(() => {
    const loaded = loadSave();
    const firstVisit = !loaded.settingsIntroSeen;
    const initialSave = firstVisit ? { ...loaded, settingsIntroSeen: true } : loaded;
    saveRef.current = initialSave;
    hintSeen.current = loaded.hintSeen;
    /* eslint-disable react-hooks/set-state-in-effect */
    setSave(initialSave);
    setHint(!loaded.hintSeen);
    if (firstVisit) setDialog("settings");
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);
  useEffect(() => {
    if (!ready) return;
    saveRef.current = save;
    persistSave(save);
  }, [save, ready]);
  useEffect(() => () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    window.clearTimeout(toastTimer.current);
    if (temporaryMusic.current) void setMusic(false);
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
    update(() => next);
    announce(next.discovered.length === HOTSPOT_COUNT
      ? "You found every stop, from the beach to the stars."
      : `Discovered: ${HOTSPOT_LABELS[id].name} (${next.discovered.length} of ${HOTSPOT_COUNT})`);
  }, [announce, update]);

  const onPlayerMove = useCallback((position: THREE.Vector3) => {
    const nextNear = Math.hypot(position.x - COTTAGE_DOOR.x, position.z - COTTAGE_DOOR.z) < 2.4;
    if (nextNear !== near.current) { near.current = nextNear; setNearDoor(nextNear); }
    const showFurniture = Math.abs(position.x) < (hasFurniture.current ? 14 : 12)
      && Math.abs(position.z + 8) < (hasFurniture.current ? 16 : 14);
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
    const key = `${Math.round(position.x / 2)}:${Math.round(position.z / 2)}`;
    if (key !== spotKey.current) { spotKey.current = key; setSpot({ x: position.x, z: position.z }); }
    if (!hintSeen.current && Math.hypot(position.x - ARRIVAL_VIEW.x, position.z - ARRIVAL_VIEW.z) > 5) {
      hintSeen.current = true;
      setHint(false);
      update((current) => ({ ...current, hintSeen: true }));
    }
  }, [update]);
  const onAssetStatus = useCallback((file: string, label: string, failed: boolean) => {
    setFailures((previous) => {
      const next = { ...previous };
      if (failed) next[file] = label;
      else delete next[file];
      return next;
    });
  }, []);
  const toggleDoor = useCallback(() => {
    if (!near.current) { announce("Walk up to the front door first."); return; }
    if (doorOpen && Math.abs(player.current.x) < 1.2 && Math.abs(player.current.z - COTTAGE_DOOR.z) < 0.85) {
      announce("Step clear of the doorway before closing it.");
      return;
    }
    setDoorOpen((open) => !open);
  }, [announce, doorOpen]);
  const interact = useCallback(() => {
    if (modalOpen || stargazing) return;
    if (petTarget) {
      setPipPetKey((key) => key + 1);
      void playPipChirp().catch(() => announce("Pip's chirp could not play. Check your browser audio settings."));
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
        standingSpot.current.copy(player.current);
        touch.current.x = touch.current.z = 0;
        setTeleport({ key: ++travelKey.current, position: [PIER_ROCK.x, DOCK.deckY, PIER_ROCK.z] });
        setStargazing(true);
        discover("pier-rock");
        temporaryMusic.current = getMusicState() === "off";
        if (getMusicState() !== "on") void setMusic(true).catch(() => announce("Music couldn't start. Use the music button to try again."));
      } else if (hotspot.id === "telescope") {
        setSkyOpen(true);
        discover("telescope");
      } else {
        setPanelId(hotspot.id);
        discover(hotspot.id);
      }
      return;
    }
    if (nearDoor && (!doorOpen || indoors)) toggleDoor();
  }, [modalOpen, stargazing, petTarget, hotspot, traveller.state, nearDoor, doorOpen, indoors, toggleDoor, discover, announce]);
  const standUp = useCallback(() => {
    if (temporaryMusic.current) void setMusic(false);
    temporaryMusic.current = false;
    setTeleport({ key: ++travelKey.current, position: standingSpot.current.toArray() });
    setStargazing(false);
    announce("Back on the pier.");
  }, [announce]);
  const openMap = useCallback(() => {
    setMapHere({ ...view.current });
    setDialog("map");
  }, []);
  const travelTo = useCallback((place: Place) => {
    setDialog(null);
    setPanelId(null);
    const jump = () => {
      if (place.zone === "inside") setDoorOpen(true);
      travelKey.current += 1;
      setTeleport({ key: travelKey.current, position: [place.x, groundHeightAt(place.x, place.z), place.z] });
      setFading(false);
      announce(`You are at: ${place.label}`);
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
      if (event.defaultPrevented || event.isComposing || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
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
      } else if (key === "escape" && !panelId && !dialog && !skyOpen) setDialog("settings");
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [interact, openMap, panelId, dialog, skyOpen, stargazing, standUp]);
  useEffect(() => {
    if (visible) return;
    touch.current.x = 0;
    touch.current.z = 0;
  }, [visible]);

  const failed = Object.values(failures);
  const objective = objectiveFor({ indoors, nearDoor, doorOpen, discovered: save.discovered, position: spot });
  const prompt = petTarget
    ? "Say hello to Pip"
    : hotspot
    ? hotspot.id === "lamp" ? (lampOn ? "Switch the lamp off" : "Switch the lamp on")
      : hotspot.id === "firepit" && fireLit ? "Put out the firepit" : hotspot.prompt
    : nearDoor && (!doorOpen || indoors) ? (doorOpen ? "Close the front door" : "Open the front door") : null;
  return <>
    {ready && <Canvas data-island-controls="" role="img" aria-label={stargazing ? "Night sky over the pier." : touchDevice ? "Drift. Use the left pad to walk and drag the scene to look around." : "Drift. Walk with WASD or the arrow keys. Click to look around. Press M for the map."} tabIndex={stargazing ? -1 : 0}
      onCreated={({ gl }) => gl.domElement.closest<HTMLElement>("[data-island-controls]")?.focus({ preventScroll: true })}
      dpr={QUALITY_DPR[settings.quality]} frameloop={visible && !skyOpen ? "always" : "never"} camera={{ fov: 50, near: 0.1, far: 220 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}>
      <WorldScene reducedMotion={reducedMotion} doorOpen={doorOpen} player={player} view={view} lookSpeed={LOOK_SPEED[settings.look]}
        mouseLook={!touchDevice} lockAllowed={lockAllowed} onDragLook={onDragLook}
        teleport={teleport} touch={touch} onPlayerMove={onPlayerMove} onTravellerStatus={setTraveller} onAssetStatus={onAssetStatus}
        furniture={furniture} paused={modalOpen} nearest={nearest} nightOn={nightOn || stargazing} lampOn={lampOn} fireLit={fireLit} stargazing={stargazing} pipPetKey={pipPetKey} />
      {prompt && !modalOpen && !stargazing && !touchDevice && <PromptAnchor
        button={promptButton}
        hotspot={petTarget ? null : hotspot}
        targetPosition={petTarget ? [PIP_PERCH.x, islandHeight(PIP_PERCH.x, PIP_PERCH.z) + 1.2, PIP_PERCH.z] : undefined}
        player={player}
      />}
    </Canvas>}
    {stargazing && <section className={hud.gaze} aria-labelledby="pier-gaze-title">
      <div><small>END OF THE PIER</small><h2 id="pier-gaze-title">Stargazing</h2>
      </div>
      <div className={hud.gazeActions}>
        <button type="button" className={hud.chip} onClick={toggleMusic} aria-label="Stargazing music" aria-pressed={music === "on"}>
          {music === "on" ? <Volume2 /> : <VolumeX />}{music === "on" ? "Mute" : "Play music"}
        </button>
        <button ref={standButton} type="button" className={hud.chip} onClick={standUp}><Footprints />Stand up</button>
      </div>
    </section>}
    {!stargazing && <div className={modalOpen ? hud.behindDialog : undefined}>
    <TouchJoystick input={touch} />
    {!modalOpen && <WorldHud player={view} indoors={indoors} discovered={save.discovered} objective={prompt ? null : objective} toast={toast} showHint={hint && !prompt}
      nightOn={nightOn} onToggleNight={() => {
        changeSettings({ timeOfDay: nightOn ? "day" : "night" });
        document.querySelector<HTMLElement>("[data-island-controls]")?.focus({ preventScroll: true });
      }}
      touch={touchDevice} looking={looking} dragLook={dragLook} onOpenMap={openMap} onOpenSettings={() => setDialog("settings")} assetStatus={traveller.state !== "ready" || failed.length > 0 ? <div className={styles.assetStatus} role={traveller.state === "error" || failed.length > 0 ? "alert" : "status"}>
      {traveller.state === "loading" && "Loading the traveller..."}
      {traveller.state === "error" && `The traveller could not load: ${traveller.error.message}`}
      {failed.length > 0 && ` Could not load: ${failed.join(", ")}.`}
    </div> : null} />}
    {prompt && <button ref={promptButton} type="button" aria-keyshortcuts="E" className={touchDevice ? styles.touchPrompt : styles.prompt} onClick={() => {
      document.querySelector<HTMLElement>("[data-island-controls]")?.focus({ preventScroll: true });
      interact();
    }}>
      {!touchDevice && <kbd aria-hidden="true">E</kbd>}
      {prompt}
    </button>}
    </div>}
    <div className={hud.fade} data-on={fading ? "true" : "false"} aria-hidden="true" />
    {skyOpen && <TelescopeSky found={save.constellations} reducedMotion={reducedMotion} onClose={() => setSkyOpen(false)}
      onFound={(id) => update((current) => recordConstellation(current, id))} />}
    {panelId && <HousePanel content={panelContent(panelId)} onClose={() => setPanelId(null)} />}
    {dialog === "map" && <WorldMapDialog here={mapHere} indoors={indoors} discovered={save.discovered} onTravel={travelTo} onClose={() => setDialog(null)} />}
    {dialog === "settings" && <SettingsDialog settings={settings} onChange={changeSettings} music={music} onToggleMusic={toggleMusic}
      discoveredCount={save.discovered.length} onReset={resetProgress} onBackToDock={onBack} touch={touchDevice} onClose={() => setDialog(null)} />}
  </>;
}
