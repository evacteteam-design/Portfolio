"use client";

import { MODEL } from "@/lib/island/assets";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { night } from "@/lib/island/world/night";
import { loadSave } from "@/lib/island/game/world-save";
import { IslandCottage } from "../house/IslandCottage";
import { IslandDock } from "../world/IslandDock";
import { IslandLandscape } from "../world/IslandLandscape";
import { IslandSceneAssets } from "../world/IslandSceneAssets";
import styles from "../island.module.css";

interface Props {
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

function Boat({ docked, reducedMotion, onStatus }: {
  docked: boolean;
  reducedMotion: boolean;
  onStatus: (status: "ready" | "failed") => void;
}) {
  const boat = useRef<THREE.Group>(null);
  const time = useRef(0);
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

  useFrame((_, dt) => {
    if (!boat.current) return;
    time.current += Math.min(dt, 0.05);
    const progress = docked || reducedMotion ? 1 : Math.min(time.current / 12, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    boat.current.position.z = 42 - eased * 15;
    boat.current.position.y = -0.5 + (reducedMotion ? 0 : Math.sin(time.current * 1.8) * 0.05);
    boat.current.rotation.z = reducedMotion ? 0 : Math.sin(time.current * 1.2) * 0.025;
  });

  return (
    <group ref={boat} position={[-3, -0.5, 42]}>
      {model && <primitive object={model} scale={3.5} rotation={[0, Math.PI / 2, 0]} />}
    </group>
  );
}

function Scene({ docked, reducedMotion, onBoatStatus, onAssetStatus }: Omit<Props, "visible"> & {
  onBoatStatus: (status: "ready" | "failed") => void;
  onAssetStatus: (file: string, label: string, failed: boolean) => void;
}) {
  const elapsed = useRef(0);
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const portrait = size.width / size.height < 0.75;
  const [nightOn] = useState(() => loadSave().settings.timeOfDay === "night");
  useLayoutEffect(() => { night.value = nightOn ? 1 : 0; }, [nightOn]);
  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = portrait ? 65 : 45;
      camera.updateProjectionMatrix();
    }
  }, [camera, portrait]);
  useFrame(({ camera }, dt) => {
    elapsed.current += Math.min(dt, 0.05);
    const t = docked || reducedMotion ? 1 : Math.min(elapsed.current / 12, 1);
    const progress = 1 - Math.pow(1 - t, 3);
    camera.position.set(7 - 2 * progress, 9, 53 - 11 * progress);
    camera.lookAt(0, 0.5, 17);
  });
  return <>
    <fog attach="fog" args={[nightOn ? "#1d2a52" : "#b9e6f6", 65, 110]} />
    <hemisphereLight args={[nightOn ? "#5b6ba8" : "#eefaff", "#88b4a0", nightOn ? .55 : 1.1]} />
    <directionalLight position={[15, 25, 12]} intensity={nightOn ? .35 : 1.6} color={nightOn ? "#8da2ff" : "#fff1d8"} />
    <IslandLandscape reducedMotion={reducedMotion} />
    <IslandDock />
    <IslandCottage view="play" doorOpen={false} reducedMotion={reducedMotion} renderInterior={false} />
    <IslandSceneAssets furniture={false} includeBoat={false} onStatus={onAssetStatus} />
    <Boat docked={docked} reducedMotion={reducedMotion} onStatus={onBoatStatus} />
    <Diagnostics />
  </>;
}

export default function IslandArrivalScene({ docked, reducedMotion, visible }: Props) {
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
      <Scene docked={docked} reducedMotion={reducedMotion} onBoatStatus={setBoatStatus} onAssetStatus={onAssetStatus} />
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
