"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useState, type RefObject } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { islandHeight, type Spot } from "@/lib/island/world/island-layout";

interface Props {
  url: string;
  nearUrl?: string;
  player?: RefObject<THREE.Vector3>;
  spots: Spot[];
  /** World height of an unscaled instance, in metres. */
  height: number;
  /** Side length of the chunks used for frustum culling; 0 keeps one batch. */
  chunk?: number;
  /** How far the base sinks below the ground so soil clods stay hidden. */
  sink?: number;
  sway?: number;
  /** Chunks whose bounds are farther than this from the camera are not drawn; 0 draws them all. */
  maxDistance?: number;
  reducedMotion: boolean;
  onStatus?: (url: string, failed: boolean) => void;
}



function chunkSpots(spots: Spot[], size: number) {
  if (!size) return [spots];
  const cells = new Map<string, Spot[]>();
  for (const spot of spots) {
    const key = `${Math.floor(spot.x / size)}:${Math.floor(spot.z / size)}`;
    cells.set(key, [...(cells.get(key) ?? []), spot]);
  }
  return [...cells.values()];
}

function addSway(material: THREE.Material, amount: number, time: { value: number }) {
  if (!amount || !(material instanceof THREE.MeshStandardMaterial)) return material;
  const swayed = material.clone();
  swayed.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        float phase = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.5;
        float lift = max(position.y, 0.0);
        transformed.x += sin(uTime * 1.5 + phase) * ${amount.toFixed(3)} * lift;
        transformed.z += cos(uTime * 1.1 + phase * 1.3) * ${amount.toFixed(3)} * 0.6 * lift;`);
  };
  swayed.customProgramCacheKey = () => `sway-${amount}`;
  return swayed;
}

function disposeSource(scene: THREE.Group) {
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material);
  });
  for (const material of materials) {
    for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
    material.dispose();
  }
  for (const texture of textures) texture.dispose();
}

function useSource(url: string | undefined, onStatus: Props["onStatus"]) {
  const [source, setSource] = useState<THREE.Group | null>(null);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    let loaded: THREE.Group | undefined;
    new GLTFLoader().load(url, (gltf) => {
      if (cancelled) { disposeSource(gltf.scene); return; }
      loaded = gltf.scene;
      setSource(gltf.scene);
      onStatus?.(url, false);
    }, undefined, (error) => {
      if (cancelled) return;
      console.error(`Could not load ${url}`, error);
      onStatus?.(url, true);
    });
    return () => { cancelled = true; if (loaded) disposeSource(loaded); };
  }, [url, onStatus]);
  return source;
}

function modelParts(source: THREE.Group, height: number, sway: number, time: { value: number }) {
    source.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(source);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const normalize = new THREE.Matrix4().makeScale(height / size.y, height / size.y, height / size.y)
      .multiply(new THREE.Matrix4().makeTranslation(-center.x, -bounds.min.y, -center.z));
    const parts: { geometry: THREE.BufferGeometry; material: THREE.Material; base: THREE.Matrix4 }[] = [];
    source.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      parts.push({ geometry: mesh.geometry, material: addSway(material, sway, time), base: normalize.clone().multiply(mesh.matrixWorld) });
    });
    return parts;
}

export function InstancedModel({ url, nearUrl, player, spots, height, chunk = 0, sink = 0.02, sway = 0, maxDistance = 0, reducedMotion, onStatus }: Props) {
  const time = useMemo(() => ({ value: 0 }), []);
  const source = useSource(url, onStatus);
  const detail = useSource(nearUrl, onStatus);
  const batches = useMemo(() => chunkSpots(spots, chunk).map(batch => batch.map(spot => {
    const position = new THREE.Vector3(spot.x, islandHeight(spot.x, spot.z) - sink * spot.scale, spot.z);
    return {
      bounds: new THREE.Sphere(position.clone().addScaledVector(THREE.Object3D.DEFAULT_UP, height * spot.scale / 2), height * spot.scale * 1.6),
      placement: new THREE.Matrix4().compose(position, new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP, spot.rotation), new THREE.Vector3().setScalar(spot.scale)),
    };
  })), [spots, chunk, height, sink]);
  const meshes = useMemo(() => {
    if (!source) return [];
    return [source, ...(detail ? [detail] : [])].flatMap((scene, lod) => modelParts(scene, height, sway, time).flatMap(part => batches.map(batch => {
      const instanced = new THREE.InstancedMesh(part.geometry, part.material, batch.length);
      instanced.receiveShadow = true;
      const matrices = batch.map(({ placement }) => new THREE.Matrix4().multiplyMatrices(placement, part.base));
      matrices.forEach((matrix, index) => instanced.setMatrixAt(index, matrix));
      instanced.instanceMatrix.needsUpdate = true;
      instanced.computeBoundingSphere();
      if (nearUrl) instanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      return { mesh: instanced, matrices, batch, lod };
    })));
  }, [source, detail, nearUrl, height, sway, batches, time]);

  useEffect(() => () => {
    meshes.forEach(({ mesh }) => mesh.dispose());
    if (sway) new Set(meshes.map(({ mesh }) => mesh.material)).forEach(material => material.dispose());
  }, [meshes, sway]);
  const culling = useMemo(() => ({ frustum: new THREE.Frustum(), vp: new THREE.Matrix4(), previous: new THREE.Matrix4(), lastMeshes: null as typeof meshes | null }), []);
  useFrame(({ camera }, delta) => {
    if (sway && !reducedMotion && !document.hidden) time.value += Math.min(delta, 0.05);
    if (nearUrl) {
      const { vp, previous, frustum } = culling;
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      if (culling.lastMeshes === meshes && vp.equals(previous)) return;
      previous.copy(vp);
      culling.lastMeshes = meshes;
      frustum.setFromProjectionMatrix(vp);
      for (const { mesh, batch, matrices, lod } of meshes) {
        let count = 0;
        for (let i = 0; i < batch.length; i++) {
          const sphere = batch[i].bounds;
          if (!frustum.intersectsSphere(sphere)) continue;
          const distanceSq = camera.position.distanceToSquared(sphere.center);
          if (maxDistance && distanceSq > maxDistance * maxDistance) continue;
          const close = distanceSq < 11 * 11 || (player && player.current.distanceToSquared(sphere.center) < 5 * 5);
          if ((detail && close ? 1 : 0) !== lod) continue;
          mesh.setMatrixAt(count++, matrices[i]);
        }
        mesh.count = count;
        mesh.visible = count > 0;
        if (count) mesh.instanceMatrix.needsUpdate = true;
      }
    } else if (maxDistance) {
      for (const { mesh } of meshes) {
        const sphere = mesh.boundingSphere;
        if (sphere) mesh.visible = camera.position.distanceTo(sphere.center) - sphere.radius < maxDistance;
      }
    }
  });
  return <>{meshes.map(({ mesh }, index) => <primitive key={index} object={mesh} dispose={null} />)}</>;
}
