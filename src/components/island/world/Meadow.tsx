"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { inHouseZone, isGrass, islandHeight, onPath } from "@/lib/island/world/island-layout";

// Small banks of tapered blades fill the gaps between the larger flowering plants.
// Bake positions and colour once, then animate the tips in one vertex pass.
function meadow() {
  let seed = 73453;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pos: number[] = [], colors: number[] = [], tips: number[] = [];
  const root = new THREE.Color("#467341"), leaf = new THREE.Color();
  const blossom = new THREE.Color();
  for (let i = 0; i < 2700; i++) {
    const x = random() * 45 - 22.5, z = random() * 35 - 17;
    if (!isGrass(x,z,.4) || inHouseZone(x,z,-.7) || onPath(x,z,-.02)) continue;
    if (z < .52 && z > -3 && x > 1.34 && x < 9.38) continue;
    const density = .5 + .23 * Math.sin(x * 1.65 + z * .81) + .26 * Math.cos(z * 2 - x * .54);
    const patch = .09 + .20 * density;
    leaf.setHSL(.203 + random() * .09, .49, .31 + .14 * random());
    blossom.set(["#ffcf63","#ffd8ae","#fc8a8f","#b4b4ff"][i % 4]);
    for (let j = 0; j < 11; j++) {
      const u = x + random() * .84 - .42, v = z + random() * .84 - .42;
      const ground = islandHeight(u,v) - .013, top = ground + patch * (.47 + .59 * random());
      const yaw = random() * Math.PI, dx = .036 * Math.cos(yaw), dz = .036 * Math.sin(yaw);
      const bend = .15 * random() - .058;
      pos.push(u-dx,ground,v-dz, u+dx,ground,v+dz, u+bend,top,v+.054);
      colors.push(root.r,root.g,root.b, root.r,root.g,root.b, leaf.r,leaf.g,leaf.b);
      tips.push(0,0,1);
      if (density > .7 && j % 4 === 0) {
        const a = u + bend, b = v + .054;
        pos.push(a-.057,top+.028,b, a+.057,top+.028,b, a,top-.037,b+.025);
        for (let k = 0; k < 3; k++) colors.push(blossom.r,blossom.g,blossom.b);
        tips.push(1,1,1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors,3));
  geometry.setAttribute("tip", new THREE.Float32BufferAttribute(tips,1));
  // Treat the blades as translucent to sunlight rather than casting black backfaces.
  const normals = new Float32Array(pos.length);
  for (let i = 1; i < normals.length; i += 3) normals[i] = 1;
  geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  const wind = { value: 0 };
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  material.onBeforeCompile = shader => {
    shader.uniforms.wind = wind;
    shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_begin>", `
      #include <normal_fragment_begin>
      normal *= faceDirection;
    `);
    shader.vertexShader = "uniform float wind; attribute float tip;\n" + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      float gust = sin(.48*position.x - .17*position.z - 1.22*wind);
      transformed.x += tip * (.048*gust + .019*sin(3.1*wind + position.z*3.));
      transformed.z += tip * .022*cos(.8*wind + position.x);
    `);
  };
  return { geometry, material, wind };
}

export function Meadow({ reducedMotion }: { reducedMotion: boolean }) {
  const { geometry, material, wind } = useMemo(() => meadow(), []);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  useFrame((_,dt) => {
    if (!reducedMotion) wind.value += Math.min(.05,dt);
  });
  return <mesh geometry={geometry} material={material} receiveShadow />;
}
