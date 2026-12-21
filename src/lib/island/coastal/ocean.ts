import * as T from "three";
import { reefFish } from "./shoal";
import { wildlife } from "@/components/island/world/SeaLife";
import { dolphin, galleon, monster } from "@/components/island/world/ocean-models";
import { attack, leap } from "../world/encounters";
import { lagoon, shipwreck } from "./voyage";
import { seaCue } from "../game/audio";
const { sin, cos, PI } = Math;
const count = 38,
  arms = 8;
const WRECK = { x: shipwreck[0], z: shipwreck[1] };
export function ocean(world: T.Scene) {
  const swimReef=reefFish(world);
  const groups = {
    ray: wildlife("ray"),
    shark: wildlife("shark"),
    cutter: wildlife("cutter"),
    gull: wildlife("gull"),
  };
  const schools: [keyof typeof groups, number, number, number, number, number, number][] = [
    ["ray", 3.65, 13.36, 1.35, 1.17, 0.54, 0.66],
    ["ray", 17, 26, 5, 4, 0.32, 1],
    ["ray", 51, -39, 3, 5, 0.3, 1.3],
    ["shark", -55, -3, 8, 4, 0.49, 0.93],
    ["shark", 11, -58, 11, 6, 0.3, 1.2],
    ["shark", 42, 13, 5, 6, 0.46, 0.94],
    ["cutter", 0, -20, 89, 91, 0.021, 0.88],
    ["cutter", 0, -19, 112, 99, -0.014, 0.7],
  ];
  for (let i = 0; i < 10; i++)
    schools.push(["gull", i % 2 === 0 ? 0 : -11, -6, 14 + i, 7 + i, 0.13 + i * 0.011, 0.55 + 0.06 * i]);
  const creatures = schools.map(([kind, x, z, rx, rz, speed, size], j) => {
    const { geo, material } = groups[kind];
    if (kind === "ray" || kind === "shark") {
      material.transparent = true;
      material.opacity = 0.76;
      material.depthWrite = false;
    }
    const m = new T.Mesh(geo, material);
    if (material.transparent) m.renderOrder = 2;
    m.scale.setScalar(size);
    world.add(m);
    return (t: number) => {
      const a = t * speed + 1.91 * j;
      const h =
        kind === "gull"
          ? 8 + sin(a * 2) * 1.6 + j * 0.37
            : kind === "ray"
              ? -0.22 + 0.085 * sin(t)
              : kind === "shark"
                ? -0.53
                : -0.52;
      m.position.set(x + rx * cos(a), h, z + rz * sin(a));
      m.rotation.y = Math.atan2(-rx * sin(a) * speed, rz * cos(a) * speed);
      m.rotation.z = kind === "gull" ? 0.21 * sin(a) : 0.067 * cos(a * 2);
    };
  });
  const pods = new T.Group(),
    attackGroup = new T.Group();
  world.add(pods, attackGroup);
  attackGroup.position.set(WRECK.x, 0, WRECK.z);
  const body = new T.MeshToonMaterial({ vertexColors: true, side: T.DoubleSide });
  const swim = { value: 0 };
  body.onBeforeCompile = (s) => {
    s.uniforms.swim = swim;
    s.vertexShader =
      "uniform float swim;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ntransformed.y+=.26*smoothstep(.32,1.85,-position.x)*sin(swim*7.+position.x*1.65);",
      );
  };
  const geo = dolphin();
  for (const size of [0.88, 1.06, 0.71]) {
    const m = new T.Mesh(geo, body);
    m.scale.setScalar(size);
    pods.add(m);
  }
  const art = {
    ghost: new T.MeshToonMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      transparent: true,
      emissive: "#155c6c",
    }),
  };
  const ship = new T.Mesh(galleon(), art.ghost),
    head = new T.Mesh(monster(), new T.MeshToonMaterial({ vertexColors: true, side: T.DoubleSide }));
  const ball = new T.SphereGeometry(1, 9, 6);
  const tentacles = new T.InstancedMesh(ball, new T.MeshToonMaterial({ color: "#df3947" }), arms * count);
  const cups = new T.InstancedMesh(ball, new T.MeshToonMaterial({ color: "#ffad6c" }), arms * count);
  const foam = new T.InstancedMesh(ball, new T.MeshBasicMaterial({ color: "#eaffff" }), 520);
  for (const m of [tentacles, cups, foam]) m.frustumCulled = false;
  attackGroup.add(ship, head, tentacles, cups);
  world.add(foam);
  const stamp = new T.Object3D();
  let lastTime = 0,
    prev = -1,
    prevAttack = -1;
  return (moving: number, here: T.Vector3, cruise: number) => {
    swim.value = moving;
    swimReef(moving);
    for (const g of Object.values(groups)) g.time.value = moving;
    for (const move of creatures) move(moving);
    const near = cruise >= 6.25 && cruise < 12.85 ? "dolphins" : cruise >= 33.1 && cruise < 43.7 ? "kraken" : null;
    const byPier = here.z > 4 && here.z < 20 && Math.abs(here.x) < 12 && near === null;
    const LAGOON = { x: byPier ? 6.83 : lagoon[0], z: byPier ? 13.5 : lagoon[1] };
    pods.position.set(LAGOON.x, 0, LAGOON.z);
    pods.scale.setScalar(byPier ? 0.44 : 1);
    const t = near === "dolphins" ? cruise - 6.25 : byPier ? (moving + 2.4) % 9 : moving % 8;
    const age = near === "kraken" ? cruise - 33.1 : cruise < 0 && here.x < -35 ? moving % 14 : 1.32;
    if (moving > lastTime) {
      if (byPier || near === "dolphins" || Math.hypot(here.x - lagoon[0], here.z - lagoon[1]) < 23) {
        if (prev < 1.3 && t >= 1.3) seaCue("whistle", 0.3);
        if (prev < 3.25 && t >= 3.25) seaCue("splash", 0.46);
      }
      if (here.x < -35 && prevAttack < 4.82 && age >= 4.82) seaCue("timber");
    }
    lastTime = moving;
    prev = t;
    prevAttack = age;
    let drops = 0;
    const splash = (x: number, z: number, age: number, r: number) => {
      if (age < 0 || age > 1.28) return;
      for (let i = 0; i < 21; i++) {
        const a = i * 2.4,
          f = age * 0.81,
          h = 4 * f * (1 - f);
        const w = 0.095 * r * (1 - f);
        stamp.scale.set(w, w * (1.12 + sin(i * i) * 0.42), w);
        stamp.position.set(
          x + cos(a) * r * (0.25 + f * 1.63),
          0 + 0.11 + h * (i % 3 ? 0.19 : 1.24) * r,
          z + sin(a) * r * (0.28 + f * 1.94),
        );
        stamp.updateMatrix();
        foam.setMatrixAt(drops++, stamp.matrix);
      }
    };

    pods.children.forEach((m, i) => {
      const arc = leap(t, i);
      m.visible = (!byPier || i === 0) && arc.t > -0.12 && arc.t < 1.12;
      m.position.set(arc.x, arc.y, arc.z);
      m.rotation.z = arc.pitch;
      m.rotation.x = 0.21 * sin(arc.t * PI + i);
      splash(LAGOON.x - (4.3 + i * 0.81) * pods.scale.x, LAGOON.z + arc.z * pods.scale.z, arc.t * 2.24, 0.85);
      splash(LAGOON.x + (6.3 - i * 0.81) * pods.scale.x, LAGOON.z + arc.z * pods.scale.z, (arc.t - 1) * 2.24, 1.11);
    });
    const { grab, rise, sink, opacity } = attack(age);
    attackGroup.visible = here.x < -13 || near === "kraken";
    if (attackGroup.visible) {
      ship.position.set(4.6 - grab * 1.45, 0.12 * sin(moving * 1.86) + grab * 0.33 - sink * 11.3, -2.6 + grab * 2);
      ship.scale.setScalar(1 - 0.57 * sink);
      ship.rotation.set(
        0.09 * sin(2 * moving) + 0.66 * sink,
        0.24 * sin(moving * 0.51),
        -0.04 + 0.31 * grab * sin(moving * 2.41) + sink * 0.57,
      );
      art.ghost.opacity = opacity;
      ship.visible = opacity > 0.015;
      head.position.y = -6.27 * (1 - rise) + 1.07 * rise + 0.19 * sin(moving * 2.37);
      head.rotation.x = 0.136 * sin(moving * 1.52);
      head.visible = rise > 0.01;
      tentacles.visible = cups.visible = rise > 0.035;
      if (rise > 0.035) {
        for (let i = 0; i < arms; i++) {
          const a = (i * 2 * PI) / arms + 0.36;
          for (let j = 0; j < count; j++) {
            const u = j / (count - 1),
              v = a + u * 0.67 + 0.27 * sin(moving * 1.62 + i + u * 3.1);
            const curl = grab * (1 - sink * 0.91);
            const r = 4.4 + u * 4.47 + sin(PI * u) * 1.62 - curl * 5.74 * u ** 3;
            const x = r * cos(v),
              z = r * sin(v),
              y =
                -0.81 +
                rise * u * (7.32 + 1.88 * sin(i * 4.63) + 1.23 * cos(u * 3.18 + moving * 2 + i)) -
                u ** 4 * curl * 3.56 -
                rise * sink * u * 6.31;
            const size = (1.06 - 0.77 * u) * (0.52 + 0.48 * rise);
            stamp.position.set(x, y, z);
            stamp.scale.set(size, size * 1.12, size);
            stamp.updateMatrix();
            tentacles.setMatrixAt(i * count + j, stamp.matrix);
            stamp.position.set(x - size * 0.84 * cos(v), y, z - size * 0.84 * sin(v));
            stamp.scale.setScalar(size * 0.415);
            stamp.updateMatrix();
            cups.setMatrixAt(i * count + j, stamp.matrix);
          }
          splash(WRECK.x + 4.7 * cos(a), WRECK.z + 4.7 * sin(a), age - 1.27 - i * 0.14, 1.61);
          splash(WRECK.x + 3.8 * cos(a), WRECK.z + 3.8 * sin(a), age - 6.56 - i * 0.19, 1.58);
        }
        tentacles.instanceMatrix.needsUpdate = cups.instanceMatrix.needsUpdate = true;
      }
    }
    foam.count = drops;
    foam.instanceMatrix.needsUpdate = true;
  };
}
