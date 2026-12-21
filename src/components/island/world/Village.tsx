"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { night } from "@/lib/island/world/night";
import { seabed } from "@/lib/island/world/channels";
import { PIP_PERCH } from "@/lib/island/world/island-layout";
import { Clay, clayStock, cream, honey, ink, randomSequence } from "./clay";
import { garden } from "./garden";
import { neighbourhood, rotor } from "./architecture";

function kit() {
  const sky = new Clay(),
    bird = new Clay(),
    rng = randomSequence(991);
  for (let i = 0; i < 23; i++) {
    const a = (6.283 * i) / 23,
      r = 169 + rng() * 25;
    sky.at(r * Math.sin(a), 32 + rng() * 57, r * Math.cos(a), a, () => {
      for (let k = -3; k <= 3; k++) {
        const h = 13 - 2.8 * Math.abs(k) + rng() * 4;
        sky.oval("#fff8ed", k * 6.54, h * 0.49, 0, h * 1.16, h * 0.84, h);
        sky.oval("#fffdf6", k * 6.54, h * 0.21, -5, h, h * 0.61, h);
      }
    });
  }
  bird.oval(cream, 0, 0.43, 0, 0.44, 0.443, 0.41);
  bird.oval("#fffcdf", 0, 0.69, 0, 0.36, 0.34, 0.336);
  bird.oval(honey, 0, 0.65, 0.334, 0.081, 0.063, 0.106);
  for (const s of [-1, 1]) {
    bird.oval("#609eae", s * 0.362, 0.43, -0.061, 0.128, 0.221, 0.216, 0, 0, s * 0.27);
    bird.bead(ink, 0.149 * s, 0.73, 0.296, 0.043, 0.064, 0.052);
    bird.bead("#fffefb", 0.149 * s, 0.76, 0.344, 0.015);
    bird.oval("#ff8d60", s * 0.21, 0.655, 0.266, 0.056, 0.034, 0.038);
    bird.bead(honey, s * 0.136, 0.092, 0.11, 0.102, 0.067, 0.123);
  }
  const wind = clayStock(true);
  return {
    ...garden(),
    ...neighbourhood(),
    rotor: rotor(),
    pip: bird.geometry(),
    sky: sky.geometry(),
    mat: clayStock().material,
    wind: wind.material,
    time: wind.breeze,
    light: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    clouds: new T.MeshLambertMaterial({ vertexColors: true, fog: false }),
  };
}
const windowNight = new T.Color("#ffab42");
const millY = seabed(-38, -36) + 7.8;
export function Village({ calm, pet, player }: { calm: boolean; pet: number; player: React.RefObject<T.Vector3> }) {
  const art = useMemo(() => kit(), []);
  const root = useRef<T.Group>(null),
    rotor = useRef<T.Mesh>(null),
    sky = useRef<T.Mesh>(null),
    pip = useRef<T.Mesh>(null),
    beacon = useRef<T.Group>(null);
  const grove = useRef<T.Group>(null);
  const clock = useRef(0),
    hop = useRef(0);
  useEffect(() => {
    root.current?.traverse((o) => {
      if (o.name !== "clouds") o.layers.enable(4);
    });
    return () => {
      art.chunks.forEach((c) => {
        c.near.dispose();
        c.far.dispose();
      });
      Object.values(art).forEach((o) => {
        if ("dispose" in o) o.dispose();
      });
    };
  }, [art]);
  useEffect(() => {
    if (pet) hop.current = 0.93;
  }, [pet]);
  useFrame(({ camera }, dt) => {
    grove.current?.children.forEach((g, i) => {
      const c = art.chunks[i];
      const r = Math.hypot(camera.position.x - c.x, camera.position.z - c.z);
      g.visible = r < 142;
      const close = r < (g.children[0].visible ? 43 : 38);
      g.children[0].visible = close;
      g.children[1].visible = !close;
    });
    const t = (clock.current += calm ? 0 : Math.min(0.06, dt));
    art.time.value = t;
    art.light.color
      .set("#88a3b8")
      .lerp(windowNight, night.value)
      .multiplyScalar(0.72 + 1.54 * night.value);
    if (rotor.current) rotor.current.rotation.z = t * -0.67;
    if (beacon.current) {
      beacon.current.rotation.y = t * 0.62;
      beacon.current.visible = night.value > 0.28;
    }
    if (sky.current) {
      sky.current.rotation.y = t * 0.006;
      sky.current.visible = night.value < 0.95;
      art.clouds.color.setScalar(1 - night.value);
      art.clouds.emissive.setScalar(0.35 * (1 - night.value));
    }
    if (pip.current) {
      hop.current = Math.max(0, hop.current - dt);
      const target = Math.atan2(player.current.x - PIP_PERCH.x, player.current.z - PIP_PERCH.z);
      pip.current.rotation.y += Math.sin(target - pip.current.rotation.y) * Math.min(1, 6 * dt);
      pip.current.rotation.z = 0.07 * Math.sin(t * 1.71);
      pip.current.position.y = 0.082 + (calm ? 0 : 0.64 * Math.abs(Math.sin(hop.current * 6.75)));
      pip.current.scale.y = 1 + 0.039 * Math.sin(t * 2.66);
    }
  });
  return (
    <group ref={root}>
      <mesh geometry={art.buildings} material={art.mat} castShadow receiveShadow />
      <mesh geometry={art.lamps} material={art.light} />
      <mesh geometry={art.trees} material={art.mat} receiveShadow />
      <group ref={grove}>
        {art.chunks.map((c) => (
          <group key={c.x + "," + c.z}>
            <mesh geometry={c.near} material={art.wind} castShadow receiveShadow />
            <mesh geometry={c.far} material={art.wind} />
          </group>
        ))}
      </group>
      <mesh ref={rotor} position={[-38, millY, 3.75 - 36]} geometry={art.rotor} material={art.mat} />
      <mesh ref={pip} position={[PIP_PERCH.x, 0.08, PIP_PERCH.z]} geometry={art.pip} material={art.mat} />
      <mesh name="clouds" ref={sky} geometry={art.sky} material={art.clouds} />
      <group ref={beacon} position={[1, seabed(1, -59) + 14, -59]}>
        <mesh rotation-x={-Math.PI / 2} position={[0, 0, 27]}>
          <coneGeometry args={[4.12, 54, 18, 1, true]} />
          <meshBasicMaterial
            color="#ffdf85"
            transparent
            opacity={0.099}
            depthWrite={false}
            blending={T.AdditiveBlending}
          />
        </mesh>
      </group>
    </group>
  );
}
