"use client";

import { MODEL } from "@/lib/island/assets";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { night } from "@/lib/island/world/night";
import { loadSave } from "@/lib/island/game/world-save";
import { IslandCottage } from "../house/IslandCottage";
import { RenderBudget } from "../world/RenderBudget";
import { BoatWake } from "../world/IslandWater";
import { IslandDock } from "../world/IslandDock";
import { IslandLandscape } from "../world/IslandLandscape";
import { IslandSceneAssets } from "../world/IslandSceneAssets";
import styles from "../island.module.css";

interface Props {
  onDock: () => void;
  docked: boolean;
  reducedMotion: boolean;
  visible: boolean;
}

function Diagnostics() {
  const gl = useThree((state) => state.gl);
  const sample = useRef({ frames: 0, seconds: 0, fps: 0 });
  useFrame((_, dt) => {
    if (process.env.NODE_ENV === "production" || document.hidden) return;
    sample.current.frames++;
    sample.current.seconds += dt;
    if (sample.current.seconds >= 3) {
      sample.current.fps = sample.current.frames / sample.current.seconds;
      sample.current.frames = 0;
      sample.current.seconds = 0;
    }
  });
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const target = window as Window & {
      __islandMetrics?: () => { fps: number; calls: number; triangles: number };
    };
    target.__islandMetrics = () => ({
      fps: sample.current.fps,
      calls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
    });
    return () => { delete target.__islandMetrics; };
  }, [gl]);
  return null;
}

function Boat({ docked, reducedMotion, onStatus, elapsed }: {
  elapsed: React.RefObject<number>;
  docked: boolean;
  reducedMotion: boolean;
  onStatus: (status: "ready" | "failed") => void;
}) {
  const boat = useRef<THREE.Group>(null);
  const [model, setModel] = useState<THREE.Group | null>(null);

  useEffect(() => {
    let cancelled = false;
    let loaded: THREE.Group | undefined;
    const dispose = (scene: THREE.Group) => {
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => {
          if (material instanceof THREE.MeshStandardMaterial) material.map?.dispose();
          material.dispose();
        });
      });
    };
    new GLTFLoader().load(MODEL.vehicles.boat, (gltf) => {
      if (cancelled) {
        dispose(gltf.scene);
        return;
      }
      let hasTexture = false;
      gltf.scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        if (materials.some((material) => material instanceof THREE.MeshStandardMaterial && material.map)) {
          hasTexture = true;
        }
      });
      if (!hasTexture) {
        console.error("The island boat loaded without its expected texture");
        dispose(gltf.scene);
        onStatus("failed");
        return;
      }
      loaded = gltf.scene;
      setModel(loaded);
      onStatus("ready");
    }, undefined, (error) => {
      if (!cancelled) {
        console.error("Could not load the island boat", error);
        onStatus("failed");
      }
    });
    return () => {
      cancelled = true;
      if (loaded) dispose(loaded);
    };
  }, [onStatus]);

  useFrame(() => {
    if (!boat.current) return;
    const t = reducedMotion ? 0 : elapsed.current;
    const progress = docked || reducedMotion ? 1 : Math.min(t / 12, 1);
    const sail = 1 - Math.pow(1 - progress, 2);
    boat.current.position.set(-3 - 1.6 * sail, -.78 + Math.sin(t * 1.8) * .053, 42 - sail * 15);
    boat.current.rotation.set(.016 * Math.sin(t * 1.6), -.8 * sail, Math.sin(t * 1.2) * .041);
  });

  return <>
    {model && <BoatWake vessel={boat} elapsed={elapsed} reducedMotion={reducedMotion} />}
    <group ref={boat} position={[-3, -0.5, 42]}>
      {model && <primitive object={model} scale={3.5} rotation={[0, Math.PI / 2, 0]} />}
    </group>
  </>;
}

function Scene({ docked, reducedMotion, onBoatStatus, onAssetStatus, onDock, loading }: Omit<Props, "visible"> & {
  loading: boolean;
  onBoatStatus: (status: "ready" | "failed") => void;
  onAssetStatus: (file: string, label: string, failed: boolean) => void;
}) {
  const elapsed = useRef(0);
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const portrait = size.width / size.height < 0.75;
  const [settings] = useState(() => loadSave().settings);
  const nightOn = settings.timeOfDay === "night";
  useLayoutEffect(() => { night.value = nightOn ? 1 : 0; }, [nightOn]);
  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = portrait ? 65 : 45;
      camera.updateProjectionMatrix();
    }
  }, [camera, portrait]);
  useFrame(({ camera }, dt) => {
    if (!loading) elapsed.current += Math.min(dt, .15);
    if (!docked && elapsed.current >= 12) onDock();
    const t = docked || reducedMotion ? 1 : Math.min(elapsed.current / 12, 1);
    const lift = THREE.MathUtils.smootherstep(t, 0, 1);
    const glide = 1 - (1 - t) ** 2;
    const sway = reducedMotion ? 0 : .12 * Math.sin(elapsed.current * .91);
    // Start at water level alongside the sail, then crane over the stern to reveal the path.
    camera.position.set((portrait ? -1.2 : 3.7) + (portrait ? -1 : 2) * lift, 2.2 + 5.1 * lift + sway, 53 - 14 * glide);
    camera.lookAt(-2.8 + 2.8 * lift, 1.55 - lift * .9, 32 - 16 * glide);
  });
  return <>
    <RenderBudget quality={settings.quality} />
    <fog attach="fog" args={[nightOn ? "#1d2a52" : "#b9e6f6", 65, 110]} />
    <hemisphereLight args={[nightOn ? "#879def" : "#cee9ff", "#bc9c91", nightOn ? .72 : 1.04]} />
    <directionalLight position={[-27, 34, 19]} intensity={nightOn ? 1.08 : 2.1} color={nightOn ? "#9cc9ff" : "#ffe2b4"} />
    <directionalLight position={[3, 5, -9]} intensity={.6} color="#acddff" />
    <IslandLandscape reducedMotion={reducedMotion} />
    <IslandDock />
    <IslandCottage view="play" doorOpen={false} reducedMotion={reducedMotion} renderInterior={false} />
    <IslandSceneAssets reducedMotion={reducedMotion} furniture={false} includeBoat={false} onStatus={onAssetStatus} />
    <Boat elapsed={elapsed} docked={docked} reducedMotion={reducedMotion} onStatus={onBoatStatus} />
    <Diagnostics />
  </>;
}

export default function IslandArrivalScene({ docked, reducedMotion, visible, onDock }: Props) {
  const [boatStatus, setBoatStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [failures, setFailures] = useState<Record<string, string>>({});
  const onAssetStatus = useCallback((file: string, label: string, failed: boolean) => {
    setFailures((previous) => {
      const next = { ...previous };
      if (failed) next[file] = label;
      else delete next[file];
      return next;
    });
  }, []);
  const failed = Object.values(failures);
  return <>
    <Canvas role="img" aria-label="A small sailboat arrives at the island pier."
      dpr={[1, 1.5]} frameloop={visible ? "always" : "never"} camera={{ fov: 45, near: 0.1, far: 220 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}>
      <Scene onDock={onDock} loading={boatStatus === "loading"} docked={docked} reducedMotion={reducedMotion} onBoatStatus={setBoatStatus} onAssetStatus={onAssetStatus} />
    </Canvas>
    {(boatStatus !== "ready" || failed.length > 0) && (
      <div className={styles.assetStatus} role="status">
        {boatStatus === "loading" && "Loading the boat..."}
        {boatStatus === "failed" && "The boat could not load. Please refresh to try again."}
        {failed.length > 0 && ` Could not load: ${failed.join(", ")}.`}
      </div>
    )}
  </>;
}
