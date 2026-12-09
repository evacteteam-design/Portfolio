"use client";

import { useEffect, useState } from "react";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";

import { MODEL, furnitureModel } from "@/lib/island/assets";
import { DOCK, islandHeight, PALMS, PIER_ROCK } from "@/lib/island/world/island-layout";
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
  { file: "boat", url: MODEL.vehicles.boatMoored, label: "Boat", placements: [{ position: [-4.6, -0.5, 27], height: 3, rotation: 0.25 }] },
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

function SceneModel({ model, onStatus }: {
  model: Model;
  onStatus: (file: string, label: string, failed: boolean) => void;
}) {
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
  }, [model, onStatus]);
  if (!loaded) return null;
  return <>{model.placements.map((placement, index) => {
    const scale = placement.height * loaded.unitScale, width = scale * (placement.spread ?? 1);
    return <group key={index} position={[placement.position[0], model.ground && !placement.fixedHeight ? islandHeight(placement.position[0], placement.position[2]) - 0.02 : placement.position[1], placement.position[2]]} rotation={[0, placement.rotation ?? 0, 0]} scale={[width, scale, width]}>
      <primitive object={loaded.scenes[index]} dispose={null} />
    </group>;
  })}</>;
}

export function IslandSceneAssets({ furniture, onStatus, includeBoat = true }: {
  furniture: boolean;
  onStatus: (file: string, label: string, failed: boolean) => void;
  includeBoat?: boolean;
}) {
  return <>
    {OUTDOOR.filter((model) => includeBoat || model.file !== "boat").map((model) => <SceneModel key={model.file} model={model} onStatus={onStatus} />)}
    {furniture && FURNITURE.map((model) => <SceneModel key={model.file} model={model} onStatus={onStatus} />)}
  </>;
}
