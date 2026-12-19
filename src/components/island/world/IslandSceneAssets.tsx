"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useState, type RefObject } from "react";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";

import { treeBlocksInterior } from "@/lib/island/world/island-collision";
import { BoatWake } from "./IslandWater";
import { MODEL, furnitureModel } from "@/lib/island/assets";
import { DOCK, islandHeight, MOORED_BOAT, PALMS, PIER_ROCK } from "@/lib/island/world/island-layout";
import { FURNITURE as LAYOUT } from "@/lib/island/house/house-layout";

type Placement = { position: [number, number, number]; height: number; rotation?: number; fixedHeight?: boolean; spread?: number };
type Model = { file: string; url: string; label: string; placements: Placement[]; ground?: boolean };

const OUTDOOR: Model[] = [
  { file: "palm", url: MODEL.flora.palm, label: "Palm trees", ground: true, placements:
    PALMS.map(({ x, z, height, rotation }) => ({ position: [x, 0.08, z], height, rotation })) },
  { file: "fruit", url: MODEL.flora.fruit, label: "Fruit tree", ground: true, placements: [{ position: [15, 0.08, -7], height: 5.5 }] },
  { file: "rock", url: MODEL.flora.rock, label: "Beach rocks", ground: true, placements: [
    { position: [-19, 0.08, 7], height: 1.4 }, { position: [16, 0.08, 12], height: 1.1, rotation: 2 },
    { position: [-24, 0.08, 12], height: 1.8, rotation: 1 }, { position: [24, 0.08, -2], height: 1.5, rotation: 4 },
    { position: [PIER_ROCK.x, DOCK.deckY, PIER_ROCK.z], height: PIER_ROCK.height, fixedHeight: true, spread: 2.5 },
  ] },
  { file: "boat", url: MODEL.vehicles.boatMoored, label: "Boat", placements: [{ position: [MOORED_BOAT.x, -0.76, MOORED_BOAT.z], height: 3, rotation: MOORED_BOAT.yaw }] },
];

const LABELS: Record<string, string> = {
  bookshelf: "Bookshelf", desk: "Desk", laptop: "Laptop", mug: "Mug", clock: "Clock", workbench: "Workbench", chest: "Chest",
  cat: "Sleeping cat", bed: "Bed", lamp: "Lamp", book: "Journal", telescope: "Telescope",
};

const FURNITURE: Model[] = Object.entries(LAYOUT).map(([file, placement]) => ({ file, url: furnitureModel(file), label: LABELS[file] ?? file, placements: [placement] }));

function disposeModel(gltf: GLTF) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  gltf.scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    geometries.add(object.geometry);
    (Array.isArray(object.material) ? object.material : [object.material]).forEach((material) => materials.add(material));
  });
  materials.forEach((material) => {
    Object.values(material).forEach((value) => { if (value instanceof THREE.Texture) textures.add(value); });
    material.dispose();
  });
  textures.forEach((texture) => texture.dispose());
  geometries.forEach((geometry) => geometry.dispose());
}

// Bend in world space so trees with different scale and yaw share one breeze.
function canopy(material: THREE.MeshStandardMaterial, wind: { value: number }) {
  material.onBeforeCompile = shader => {
    shader.uniforms.wind = wind;
    shader.vertexShader = "uniform float wind;\n" + shader.vertexShader.replace("#include <project_vertex>", `
      vec3 stem = (modelMatrix * vec4(transformed,1.)).xyz;
      float weight = smoothstep(.35, 5.9, stem.y);
      float wave = sin(wind * 1.22 - .48 * stem.x + .17 * stem.z);
      float flutter = sin(wind * 3. + stem.x * 2.1 + stem.z * 1.6);
      stem.x += weight * (.18 * wave + .028 * flutter);
      stem.z += weight * .067 * sin(wind * .93 + stem.z * .57);
      stem.y += weight * .052 * flutter;
      vec4 mvPosition = viewMatrix * vec4(stem,1.);
      gl_Position = projectionMatrix * mvPosition;
    `);
  };
}

function SceneModel({ model, onStatus, wind, indoorTarget }: {
  indoorTarget?: RefObject<THREE.Vector3>;
  wind: { value: number };
  model: Model;
  onStatus: (file: string, label: string, failed: boolean) => void;
}) {
  const scene = useThree(s => s.scene);
  const [loaded, setLoaded] = useState<{ scenes: THREE.Group[]; unitScale: number } | null>(null);
  useEffect(() => {
    let cancelled = false;
    let owned: GLTF | undefined;
    const failures: string[] = [];
    const manager = new THREE.LoadingManager();
    manager.onError = (url) => failures.push(url);
    const { url } = model;
    new GLTFLoader(manager).load(url, (gltf) => {
      if (cancelled) {
        disposeModel(gltf);
        return;
      }
      const bounds = new THREE.Box3().setFromObject(gltf.scene);
      const size = bounds.getSize(new THREE.Vector3());
      if (failures.length || bounds.isEmpty() || !Number.isFinite(size.y) || size.y <= 0) {
        console.error(`Invalid island asset: ${model.label}`, failures);
        disposeModel(gltf);
        onStatus(model.file, model.label, true);
        return;
      }
      const center = bounds.getCenter(new THREE.Vector3());
      gltf.scene.position.set(-center.x, -bounds.min.y, -center.z);
      gltf.scene.traverse(object => {
        if (object instanceof THREE.Mesh) {
          if (model.file === "palm" || model.file === "fruit") {
            for (const material of [object.material].flat()) {
              if (material instanceof THREE.MeshStandardMaterial) canopy(material, wind);
            }
          }
          object.castShadow = model.file !== "boat";
          object.receiveShadow = true;
        }
      });
      owned = gltf;
      setLoaded({ scenes: model.placements.map(() => gltf.scene.clone(true)), unitScale: 1 / size.y });
      onStatus(model.file, model.label, false);
    }, undefined, (error) => {
      if (!cancelled) {
        console.error(`Could not load island asset: ${model.label}`, error);
        onStatus(model.file, model.label, true);
      }
    });
    return () => {
      cancelled = true;
      if (owned) disposeModel(owned);
    };
  }, [model, onStatus, wind]);
  useLayoutEffect(() => {
    if (!loaded) return;
    const refresh = () => scene.traverse(object => {
      if (object instanceof THREE.DirectionalLight && object.castShadow) object.shadow.needsUpdate = true;
    });
    refresh();
    return refresh;
  }, [loaded, scene]);
  useFrame(({ camera }) => {
    if (!loaded) return;
    if (model.file === "palm" || model.file === "fruit") {
      for (let i = 0; i < model.placements.length; i++) {
        const { position, height } = model.placements[i];
        const tree = loaded.scenes[i];
        tree.visible = !indoorTarget || !treeBlocksInterior(
          camera.position, indoorTarget.current, position[0], position[2], height, !tree.visible,
        );
      }
    }
    if (model.file === "boat") {
      const boat = loaded.scenes[0];
      boat.rotation.z = .033 * Math.sin(wind.value * 1.12);
      boat.rotation.x = .024 * Math.sin(wind.value * .83);
    }
  });
  if (!loaded) return null;
  return <>{model.placements.map((placement, index) => {
    const scale = placement.height * loaded.unitScale, width = scale * (placement.spread ?? 1);
    return <group key={index} position={[placement.position[0], model.ground && !placement.fixedHeight ? islandHeight(placement.position[0], placement.position[2]) - 0.02 : placement.position[1], placement.position[2]]} rotation={[0, placement.rotation ?? 0, 0]} scale={[width, scale, width]}>
      <primitive object={loaded.scenes[index]} dispose={null} />
    </group>;
  })}</>;
}

export function IslandSceneAssets({ furniture, onStatus, includeBoat = true, reducedMotion, indoorTarget }: {
  indoorTarget?: RefObject<THREE.Vector3>;
  reducedMotion: boolean;
  furniture: boolean;
  onStatus: (file: string, label: string, failed: boolean) => void;
  includeBoat?: boolean;
}) {
  const wind = useMemo(() => ({ value: 0 }), []);
  useFrame((_, dt) => {
    if (!reducedMotion) wind.value += Math.min(.05, dt);
  });
  return <>
    {includeBoat && <BoatWake reducedMotion={reducedMotion} />}
    {OUTDOOR.filter((model) => includeBoat || model.file !== "boat").map((model) => <SceneModel indoorTarget={indoorTarget} wind={wind} key={model.file} model={model} onStatus={onStatus} />)}
    {furniture && FURNITURE.map((model) => <SceneModel wind={wind} key={model.file} model={model} onStatus={onStatus} />)}
  </>;
}
