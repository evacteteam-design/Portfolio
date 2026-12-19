"use client";

import { Suspense, useEffect, useMemo } from "react";
import { useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { night } from "@/lib/island/world/night";
import { pathLamps } from "./IslandLights";
import { MODEL } from "@/lib/island/assets";
import { PALMS, PIP_PERCH, SEABED_LEVEL, generateFlora, levelled, pathCentre } from "@/lib/island/world/island-layout";

// Paint contact occlusion once in world space. It follows slopes without decal z-fighting.
function groundPaint(map: THREE.Texture) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 1024, 1024);
  ctx.translate(512, 512);
  ctx.scale(16, 16);
  function shade(x: number, z: number, rx: number, rz: number, alpha: number) {
    ctx.save();
    ctx.translate(x, z);
    ctx.scale(rx, rz);
    const brush = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    brush.addColorStop(0, "black");
    brush.addColorStop(1, "transparent");
    ctx.fillStyle = brush;
    ctx.globalAlpha = alpha;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  for (const spots of Object.values(generateFlora())) {
    for (const { x, z, scale } of spots) shade(x, z, scale * .84, scale * .68, .66);
  }
  for (const { x, z } of PALMS) shade(x, z, 2, 1.6, .78);
  for (let i = 0; i < 10; i++) {
    const z = -.8 + i * 1.7;
    shade(pathCentre(z) + Math.sin(i * 2) * .2, z, 1.38, .92, .86);
  }
  for (let x = -8.6; x <= 8.6; x += .7) shade(x, -2.65, 1.5, 1.1, .56);
  shade(PIP_PERCH.x, PIP_PERCH.z, .76, .55, .83);
  const ao = new THREE.CanvasTexture(canvas);
  ao.flipY = false;
  const material = new THREE.MeshLambertMaterial({ map });
  material.onBeforeCompile = shader => {
    shader.uniforms.dusk = night;
    shader.uniforms.lamps = { value: pathLamps.map(({ x, z }) => new THREE.Vector2(x, z)) };
    shader.uniforms.contact = { value: ao };
    shader.vertexShader = "varying vec3 ground;\n" + shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\n ground = (modelMatrix * vec4(position, 1.)).xyz;");
    shader.fragmentShader = "varying vec3 ground; uniform sampler2D contact; uniform float dusk; uniform vec2 lamps[4];\n" + shader.fragmentShader.replace("#include <color_fragment>", `
      #include <color_fragment>
      float shade = texture2D(contact, ground.xz / 64. + .5).r;
      float grass = smoothstep(.01, .15, diffuseColor.g - diffuseColor.r);
      float variation = .5 + .25 * sin(.42 * ground.x + .25 * ground.z) + .25 * sin(.67 * ground.z - .31 * ground.x);
      diffuseColor.rgb *= mix(vec3(1.), mix(vec3(.49,.84,1.22), vec3(.93,1.03,1.06), variation), grass);
      diffuseColor.rgb *= mix(vec3(.16,.25,.35), vec3(1.), shade);
    `).replace("#include <opaque_fragment>", `
      float pool = 0.;
      for (int i = 0; i < 4; i++) {
        vec2 d = ground.xz - lamps[i];
        pool += exp(-dot(d,d) * .62) + exp(-dot(d,d) * 6.);
      }
      vec2 path = ground.xz * vec2(.48,.14);
      pool += .52 * exp(-dot(path,path));
      outgoingLight += pool * dusk * vec3(.84,.38,.043) * (.11 + diffuseColor.g);
      #include <opaque_fragment>
    `);
  };
  return { material, ao };
}

function PaintedGround() {
  const { scene } = useLoader(GLTFLoader, MODEL.world.island);
  const { geometry, map } = useMemo(() => {
    const mesh = scene.getObjectByProperty("isMesh", true);
    if (!(mesh instanceof THREE.Mesh) || !(mesh.material instanceof THREE.MeshStandardMaterial) || !mesh.material.map) {
      throw new Error("The island model must contain a mesh with its painted ground texture.");
    }
    const geometry = mesh.geometry.clone();
    const positions = geometry.getAttribute("position");
    for (let i = 0; i < positions.count; i++) {
      positions.setY(i, levelled(positions.getY(i), positions.getX(i), positions.getZ(i)));
    }
    geometry.computeVertexNormals();
    return { geometry, map: mesh.material.map };
  }, [scene]);
  const { material, ao } = useMemo(() => groundPaint(map), [map]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); ao.dispose(); }, [geometry, material, ao]);
  return <mesh receiveShadow geometry={geometry} material={material} />;
}

export function IslandGround() {
  return <>
    <mesh position={[0, SEABED_LEVEL - 0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[220, 48]} />
      {/* Match the baked sandy skirt's edge texel and its lighting on both sides of the mesh seam. */}
      <meshLambertMaterial color="#e8c083" />
    </mesh>
    <Suspense fallback={null}><PaintedGround /></Suspense>
  </>;
}
