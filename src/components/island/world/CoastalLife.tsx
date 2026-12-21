"use client";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as T from "three";
import { seabed } from "@/lib/island/world/channels";
import { WATER_LEVEL } from "@/lib/island/world/island-layout";
import { seaCue } from "@/lib/island/game/audio";
import { Clay, cream, ink, clayStock } from "./clay";
import { night } from "@/lib/island/world/night";

const { cos, sin, PI } = Math;
function wildlife() {
  const whale = new Clay(),
    fish = new Clay();
  whale.oval("#245d87", 0, 0, 0, 2.21, 1.87, 5.22);
  whale.oval("#6aa3b2", 0, -0.71, 0.81, 2.08, 1.28, 4.45);
  whale.oval("#285474", 0, -0.12, -4.4, 1.126, 1.03, 3.91);
  for (const s of [-1, 1]) {
    whale.oval("#36678a", 1.04 * s, 0.07, -7.61, 1.6, 0.242, 0.814, 0, s * 0.42);
    whale.oval("#225977", s * 2.28, -0.76, 0.46, 0.89, 0.28, 1.86, 0, -s * 0.64, -0.27 * s);
    whale.bead(ink, 1.741 * s, 0.27, 2.91, 0.136);
    whale.bead(cream, 1.836 * s, 0.336, 2.948, 0.056);
    fish.oval("#78e6dc", 0, 0, 0.22 * s, 0.173, 0.041, 0.32, -0.39 * s, -s * 0.24);
    fish.oval("#ffbc22", -0.37, 0.064 * s, 0, 0.154, 0.064, 0.063, 0, 0, -s * 0.36);
  }
  fish.oval("#08a5bf", 0, 0, 0, 0.33, 0.12, 0.13);
  fish.oval("#fff1ca", 0, -0.053, 0, 0.28, 0.083, 0.12);
  fish.bead(ink, 0.207, 0.034, 0.101, 0.021);
  return { fish: fish.geometry(), whale: whale.geometry(), mat: clayStock().material };
}
export function CoastalLife({
  player,
  motion,
  aboard,
  calm,
}: {
  player: RefObject<T.Vector3>;
  motion: RefObject<{ heading: number; speed: number }>;
  aboard: boolean;
  calm: boolean;
}) {
  const art = useMemo(() => wildlife(), []),
    whale = useRef<T.Group>(null),
    shoal = useRef<T.Group>(null),
    smoke = useRef<T.Group>(null);
  const state = useRef({ clock: 0, next: 8, start: -7, dir: 1, period: 14, phase: 0 });
  useEffect(() => () => Object.values(art).forEach((v) => v.dispose()), [art]);
  useFrame((_, dt) => {
    const step = calm ? 0 : Math.min(0.064, dt);
    const s = state.current,
      t = (s.clock += step);
    const { x, z } = player.current;
    smoke.current?.children.forEach((p, i) => {
      const f = (t * 0.26 + i * 0.1666) % 1;
      p.position.set(2.73 * f + 0.13 * sin(t * 1.36 + i), f * 4, 0.25 * cos(t * 0.5 + i));
      p.scale.setScalar(0.24 + 0.42 * f);
      if (p instanceof T.Mesh) p.material.opacity = (0.65 + night.value * 0.29) * (1 - f) ** 2;
    });
    const pod = whale.current;
    if (pod) {
      const last = s.phase;
      s.phase = (last + step / s.period) % 1;
      if (s.phase < last) s.period = 14 + Math.random() * 3;
      const a = s.phase * PI * 2;
      pod.position.set(76 + 5 * sin(t * 0.17), WATER_LEVEL - 0.71 + 1.18 * cos(a), -42 + 7.3 * sin(t * 0.23));
      pod.rotation.set(0.21 * sin(a), 0.23 * cos(t * 0.34), 0.1 * sin(a));
      if (s.phase < last && Math.hypot(x - 76, z + 42) < 30) seaCue("splash", 0.43);
      pod.children.forEach((p, j) => {
        if (!j) return;
        const u = (s.phase - 0.015 * (j % 7)) / 0.211;
        p.visible = u > 0 && u < 1;
        if (!p.visible) return;
        p.position.set(
          u * 1.68 * cos(j * 2.4),
          1.8 + 4 * u * (1 - u) * (4.14 + sin(j)),
          0.88 + u * 1.82 * sin(j * 2.4),
        );
        p.scale.setScalar(0.136 * (1 - 0.61 * u));
      });
    }
    const group = shoal.current;
    if (!group) return;
    if (aboard && motion.current.speed > 1 && t > s.next) {
      const yaw = motion.current.heading,
        px = x + sin(yaw) * 15,
        pz = z + cos(yaw) * 15;
      // Reserve clear water across the whole arc before starting a school.
      const sign = Math.random() > 0.5 ? 1 : -1;
      if ([-7, 0, 7].every((d) => seabed(px + d * cos(yaw), pz - d * sin(yaw)) < -1.24)) {
        s.start = t;
        s.dir = sign;
        group.position.set(px, WATER_LEVEL, pz);
        group.rotation.y = yaw;
        s.next = t + 6.4 + Math.random() * 9;
        seaCue("splash", sign * 0.47);
      } else s.next = t + 1.6;
    }
    group.visible = aboard && t - s.start < 2.56;
    if (group.visible)
      group.children.forEach((fish, i) => {
        const u = (t - s.start - i * 0.083) / 1.52;
        fish.visible = u >= 0 && u <= 1;
        fish.position.set((u - 0.5) * 11 * s.dir, 4 * u * (1 - u) * (1.63 + 0.43 * sin(i)), cos(i * 2) * 1.41);
        fish.rotation.set(0.35 * sin(t * 14 + i), s.dir === 1 ? 0 : PI, Math.atan((0.5 - u) * 1.99), "YXZ");
      });
  });
  return (
    <>
      <group ref={whale}>
        <mesh geometry={art.whale} material={art.mat} />
        {Array.from({ length: 22 }, (_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[1, 6, 5]} />
            <meshBasicMaterial color="#c9ffff" />
          </mesh>
        ))}
      </group>
      <group ref={shoal}>
        {Array.from({ length: 11 }, (_, i) => (
          <mesh geometry={art.fish} material={art.mat} key={i} />
        ))}
      </group>
      <group ref={smoke} position={[-5.7, 9.1, -8.56]}>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[1, 9, 7]} />
            <meshBasicMaterial color="#fff2d8" transparent depthWrite={false} />
          </mesh>
        ))}
      </group>
    </>
  );
}
