"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BUILDING_HEIGHT, buildingGeometry } from "@/lib/pip/buildingModels";
import { EARTH_RADIUS } from "@/lib/pip/constants";
import { mergeParts, outlineOf, transform } from "@/lib/pip/geometry";
import { labelFrames, pipScreen } from "@/lib/pip/labels";
import { particles } from "@/lib/pip/particles";
import { flight } from "@/lib/pip/state";
import { outlineMaterial, toonMaterial } from "@/lib/pip/toon";
import { discover, getTopicSnapshot, session, setNear } from "@/lib/pip/topicState";
import { angleBetween, getWorld, type Placement } from "@/lib/pip/world";

const UP = new THREE.Vector3(0, 1, 0);
const BEACON_LIFT = 3.1;

function placementMatrix(placement: Placement) {
  const y = placement.dir.clone();
  const z = placement.front.clone();
  const x = new THREE.Vector3().crossVectors(y, z).normalize();
  const m = new THREE.Matrix4().makeBasis(x, y, z);
  m.setPosition(placement.dir.clone().multiplyScalar(EARTH_RADIUS - 0.05));
  return m;
}

const beaconHeight = (placement: Placement) => BUILDING_HEIGHT[placement.topic.building] * placement.scale + BEACON_LIFT;
export const beaconPoint = (placement: Placement, lift = 0) =>
  placement.dir.clone().multiplyScalar(EARTH_RADIUS + beaconHeight(placement) + lift);

function Building({ placement, index, material }: { placement: Placement; index: number; material: THREE.Material }) {
  const geometry = useMemo(() => buildingGeometry(placement.topic.building, placement.topic.hue, index % 3), [placement, index]);
  const hull = useMemo(() => outlineOf(geometry), [geometry]);
  useEffect(
    () => () => {
      geometry.dispose();
      hull.dispose();
    },
    [geometry, hull],
  );
  const matrix = useMemo(() => placementMatrix(placement), [placement]);
  const outline = useMemo(() => outlineMaterial(2.4), []);
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      <group scale={placement.scale}>
        <mesh geometry={geometry} material={material} frustumCulled={false} />
        <mesh geometry={hull} material={outline} frustumCulled={false} />
      </group>
    </group>
  );
}

function starGeometry() {
  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 ? 0.46 : 1;
    const angle = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.32, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 3, curveSegments: 4 });
  geometry.translate(0, 0, -0.16);
  geometry.computeVertexNormals();
  return geometry;
}

const GOLD = new THREE.Color("#ffd86a");

/** A bouncy, glowing star above each building. Unvisited stars are brighter and livelier. */
function Beacon({ placement, geometry, hull, index }: { placement: Placement; geometry: THREE.BufferGeometry; hull: THREE.BufferGeometry; index: number }) {
  const group = useRef<THREE.Group>(null);
  const star = useRef<THREE.Group>(null);
  const color = useMemo(() => new THREE.Color().setHSL(placement.topic.hue / 360, 0.85, 0.66), [placement]);
  const material = useMemo(
    () => toonMaterial({ base: "#ffffff", shade: "#ffffff", light: "#ffffff", rim: "#ffffff", emissive: "#000000", rimAmount: 0.2 }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  const base = useMemo(() => beaconPoint(placement), [placement]);
  const outline = useMemo(() => outlineMaterial(2.2), []);
  const wasLit = useRef(false);
  const tint = useMemo(() => new THREE.Color(), []);

  useFrame(({ clock }) => {
    const g = group.current;
    const s = star.current;
    if (!g || !s) return;
    const t = clock.elapsedTime;
    const seen = session.started && getTopicSnapshot().seen.has(placement.topic.id);
    const lit = (session.highlights.get(placement.topic.id) ?? 0) > performance.now();
    const bounce = flight.reducedMotion ? 0 : Math.abs(Math.sin(t * (seen ? 1.4 : 2.4) + index)) * (seen ? 0.4 : 0.9);
    g.position.copy(base).addScaledVector(placement.dir, bounce + (lit ? 0.6 : 0));
    const squash = flight.reducedMotion ? 1 : 1 - (seen ? 0.04 : 0.12) * Math.cos(t * (seen ? 1.4 : 2.4) * 2 + index * 2);
    const size = (placement.isHub ? 1.35 : 1.05) * (lit ? 1.35 : 1) * (seen ? 0.9 : 1);
    s.scale.set(size * (2 - squash), size * squash, size);
    s.rotation.y = flight.reducedMotion ? 0 : t * 0.9 + index;
    tint.copy(color);
    if (seen) tint.lerp(GOLD, 0.65);
    const glow = lit ? 1.9 : seen ? 0.55 : 0.95;
    material.uniforms.uBase.value.copy(tint);
    material.uniforms.uShade.value.copy(tint).multiplyScalar(0.7);
    material.uniforms.uLight.value.copy(tint).lerp(new THREE.Color("#ffffff"), 0.5);
    material.uniforms.uEmit.value.copy(tint).multiplyScalar(glow);
    if (lit && !wasLit.current) particles.burst(g.position, 14, 7, tint, 1);
    wasLit.current = lit;
    // Orient the whole beacon so the star spins around the planet's local up axis.
    g.quaternion.setFromUnitVectors(UP, placement.dir);
  });

  return (
    <group ref={group}>
      <group ref={star}>
        <mesh geometry={geometry} material={material} frustumCulled={false} />
        <mesh geometry={hull} material={outline} frustumCulled={false} />
      </group>
    </group>
  );
}

function Lamps() {
  const world = getWorld();
  const { geometry, hull, material } = useMemo(() => {
    const geometry = mergeParts([
      { geometry: new THREE.CylinderGeometry(0.07, 0.1, 1.9, 8), color: "#6a56b8", matrix: transform(0, 0.95, 0) },
      { geometry: new THREE.SphereGeometry(0.28, 12, 10), color: "#ffffff", emit: 1, matrix: transform(0, 2.05, 0) },
    ]);
    return {
      geometry,
      hull: outlineOf(geometry),
      material: toonMaterial({ base: "#ffffff", vertexColors: true, windows: true, rimAmount: 0.2 }),
    };
  }, []);
  useEffect(
    () => () => {
      geometry.dispose();
      hull.dispose();
      material.dispose();
    },
    [geometry, hull, material],
  );
  const fill = (mesh: THREE.InstancedMesh | null) => {
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    world.lamps.forEach((dir, i) => {
      q.setFromUnitVectors(UP, dir);
      m.compose(dir.clone().multiplyScalar(EARTH_RADIUS - 0.05), q, new THREE.Vector3(1, 1, 1));
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  const outline = useMemo(() => outlineMaterial(1.6), []);
  return (
    <>
      <instancedMesh args={[geometry, material, world.lamps.length]} ref={fill} frustumCulled={false} />
      <instancedMesh args={[hull, outline, world.lamps.length]} ref={fill} frustumCulled={false} />
    </>
  );
}

const tmpWorld = new THREE.Vector3();
const tmpCam = new THREE.Vector3();
const tmpProject = new THREE.Vector3();
const tmpCamSpace = new THREE.Vector3();

/** Finds the nearest topic, discovers it, aims Pip's gaze and projects labels into screen space. */
function TopicWatcher() {
  const world = getWorld();
  const anchors = useMemo(() => world.placements.map((placement) => ({ placement, point: beaconPoint(placement, -0.9) })), [world]);
  useFrame(({ camera, size }) => {
    camera.updateMatrixWorld();
    let nearest: Placement | null = null;
    let nearestDistance = Infinity;
    let gaze: THREE.Vector3 | null = null;
    let gazeDistance = 40;
    for (const { placement, point } of anchors) {
      const ground = angleBetween(placement.dir, flight.up) * EARTH_RADIUS;
      const reach = placement.isHub ? 15 : 11;
      if (ground < reach && ground < nearestDistance) {
        nearest = placement;
        nearestDistance = ground;
      }
      const d = flight.pos.distanceTo(point);
      if (d < gazeDistance) {
        gazeDistance = d;
        gaze = point;
      }
      if (session.started && ground < (placement.isHub ? 12 : 8.5) && discover(placement.topic.id)) {
        particles.burst(point, 20, 8, new THREE.Color().setHSL(placement.topic.hue / 360, 0.9, 0.7), 1);
        session.onDiscover?.(placement.topic.id);
      }
    }
    flight.lookTarget = gaze;
    setNear(session.started && nearest ? nearest.topic.id : null);

    // Label projection: skip anchors behind the camera or beyond the planet's horizon.
    tmpCam.copy(camera.position);
    const camRadius = tmpCam.length();
    const horizon = Math.acos(EARTH_RADIUS / camRadius);
    tmpProject.copy(flight.pos).project(camera);
    const pipX = (tmpProject.x * 0.5 + 0.5) * size.width;
    const pipY = (-tmpProject.y * 0.5 + 0.5) * size.height;
    pipScreen.x = pipX;
    pipScreen.y = pipY;
    const margin = 34;
    for (const { placement, point } of anchors) {
      const frame = (labelFrames[placement.topic.id] ??= {
        x: 0, y: 0, alpha: 0, scale: 1, dist: 0, visible: false, edgeX: 0, edgeY: 0, edgeAngle: 0, offscreen: false,
      });
      tmpWorld.copy(point);
      const dist = tmpCam.distanceTo(tmpWorld);
      const angle = angleBetween(placement.dir, tmpCam.clone().normalize());
      tmpProject.copy(tmpWorld).project(camera);
      const inFront = tmpProject.z > -1 && tmpProject.z < 1;
      const hidden = angle > horizon + Math.acos(EARTH_RADIUS / (EARTH_RADIUS + beaconHeight(placement))) * 0.9;
      frame.visible = inFront && !hidden;
      frame.x = (tmpProject.x * 0.5 + 0.5) * size.width;
      frame.y = (-tmpProject.y * 0.5 + 0.5) * size.height;
      frame.dist = dist;
      const far = placement.isHub ? 190 : 105;
      frame.alpha = Math.max(0, Math.min(1, (far - dist) / 40));
      // Labels that would cover Pip fade back so the character stays readable.
      if (Math.abs(frame.x - pipX) < 170 && frame.y > pipY - 90 && frame.y < pipY + 150) frame.alpha *= 0.22;
      frame.scale = Math.max(0.62, Math.min(1.05, 48 / dist + 0.35));

      // Edge marker: direction to the anchor in camera space, flipped when it is behind the camera.
      tmpCamSpace.copy(tmpWorld).applyMatrix4(camera.matrixWorldInverse);
      let dx = tmpCamSpace.x;
      let dy = -tmpCamSpace.y;
      if (tmpCamSpace.z > 0) {
        dx = -dx;
        dy = -dy;
      }
      const onScreen = frame.visible && frame.x > margin && frame.x < size.width - margin && frame.y > margin + 40 && frame.y < size.height - margin;
      frame.offscreen = !onScreen;
      const length = Math.hypot(dx, dy) || 1;
      const k = Math.min((size.width / 2 - margin) / Math.abs(dx / length || 1e-4), (size.height / 2 - margin - 20) / Math.abs(dy / length || 1e-4));
      frame.edgeX = size.width / 2 + (dx / length) * k;
      frame.edgeY = size.height / 2 + (dy / length) * k + 20;
      frame.edgeAngle = Math.atan2(dy, dx);
    }
  });
  return null;
}

export function Buildings() {
  const world = getWorld();
  const material = useMemo(
    () => toonMaterial({ base: "#ffffff", shade: "#bba9e6", light: "#ffffff", vertexColors: true, windows: true, rim: "#fff0ff", rimAmount: 0.4 }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  const star = useMemo(() => starGeometry(), []);
  const hull = useMemo(() => outlineOf(star), [star]);
  useEffect(
    () => () => {
      star.dispose();
      hull.dispose();
    },
    [star, hull],
  );
  return (
    <>
      {world.placements.map((placement, index) => (
        <Building key={placement.topic.id} placement={placement} index={index} material={material} />
      ))}
      {world.placements.map((placement, index) => (
        <Beacon key={`beacon-${placement.topic.id}`} placement={placement} geometry={star} hull={hull} index={index} />
      ))}
      <Lamps />
      <TopicWatcher />
    </>
  );
}
