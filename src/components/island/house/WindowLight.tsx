"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { night } from "@/lib/island/world/night";

// A small backlit room for the distant view. This lets us leave the twelve
// interior models unloaded on the crossing. Fade into the real room on approach.
function roomTexture(study: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 448;
  const ctx = canvas.getContext("2d")!;
  const lamp = study ? 448 : 284;
  const glow = ctx.createRadialGradient(lamp, 176, 10, lamp, 176, 472);
  glow.addColorStop(0, "#fff8d2");
  glow.addColorStop(.33, "#ffcd78");
  glow.addColorStop(.75, "#cd7143");
  glow.addColorStop(1, "#773840");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 768, 448);
  ctx.fillStyle = "#6e323054";
  for (let x = 0; x < 768; x += 104) ctx.fillRect(x, 0, 3, 448);
  for (const y of [42, 50]) ctx.fillRect(0, y, 768, 3);
  const rect = (x: number, y: number, w: number, h: number, r = 0) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  };
  ctx.fillStyle = "#823f39a6";
  rect(lamp - 2, 0, 4, 123);
  ctx.beginPath();
  ctx.arc(lamp, 154, 43, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fffbe1";
  rect(lamp - 40, 153, 80, 9, 5);
  ctx.fillStyle = "#83383180";
  const shelf = study ? 130 : 518;
  for (const y of [170, 252, 334]) {
    rect(shelf, y, 154, 9);
    for (let i = 0; i < 8; i++) {
      const h = 28 + ((i * 13 + y) % 34);
      rect(shelf + 12 + i * 14, y - h, 12, h, 2);
    }
  }
  ctx.fillStyle = "#512a35ab";
  if (study) {
    rect(82, 342, 590, 108, 6);
    rect(298, 248, 138, 92, 9);
    rect(203, 293, 132, 158, 38);
  } else {
    rect(130, 310, 470, 162, 36);
    rect(395, 286, 120, 139, 24);
    rect(106, 362, 553, 96, 28);
  }
  const plant = study ? 600 : 136;
  ctx.fillStyle = "#462436dc";
  rect(plant - 31, 350, 62, 78, 12);
  rect(plant - 3, 222, 6, 150);
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1;
    ctx.beginPath();
    ctx.ellipse(plant + side * 25, 208 + i * 15, 42, 13, -side * (.2 + i % 3 * .32), 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

type Opening = { min: number; max: number; bottom: number; top: number };
export function WindowLight({ opening, furnished }: { opening: Opening; furnished: boolean }) {
  const { min, max, bottom, top } = opening;
  const texture = useMemo(() => roomTexture(min < 0), [min]);
  const pane = useRef<THREE.MeshBasicMaterial>(null);
  useEffect(() => () => texture.dispose(), [texture]);
  useFrame(({ camera }, dt) => {
    if (!pane.current) return;
    const distant = furnished ? THREE.MathUtils.smoothstep(camera.position.z, 7, 17) : 1;
    pane.current.opacity = THREE.MathUtils.damp(pane.current.opacity, distant * (.49 + .51 * night.value), 7, dt);
    pane.current.visible = pane.current.opacity > .005;
  });
  return <mesh position={[(min + max) / 2, (top + bottom) / 2, 5]} renderOrder={3}>
    <planeGeometry args={[max - min, top - bottom]} />
    <meshBasicMaterial ref={pane} map={texture} transparent opacity={furnished ? 0 : 1} depthWrite={false} toneMapped={false} />
  </mesh>;
}
