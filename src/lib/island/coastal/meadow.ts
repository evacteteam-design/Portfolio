import * as T from "three";
import { Build, tau, type V } from "./art";
import { ground, margin } from "./trails";

// Every tuft is planted on its own terrain sample. Wind is evaluated in world
// space so neighbouring patches pick up the same gust, even across draw batches.
export function meadow(b: Build, clock: { value: number }) {
  const rand = b.random;
  const tufts: T.Matrix4[] = [],
    agaves: T.Matrix4[] = [],
    blooms: T.Matrix4[] = [];
  const matrix = new T.Object3D();
  function plant(list: T.Matrix4[], x: number, y: number, z: number, s: number) {
    matrix.position.set(x, y - 0.031, z);
    matrix.rotation.set(0, tau * rand(), 0);
    matrix.scale.setScalar(s);
    matrix.updateMatrix();
    list.push(matrix.matrix.clone());
  }
  function bed(x: number, y: number, z: number, size: number) {
    plant(agaves, x, y, z, size);
    for (let j = 0; j < 5; j++) {
      const a = j * 2.4,
        d = size * (0.44 + 0.17 * rand());
      const dx = x + Math.cos(a) * d,
        dz = z + Math.sin(a) * d;
      plant(blooms, dx, ground(dx, dz), dz, size * (0.49 + rand() * 0.51));
    }
  }
  for (let i = 0; i < 6700; i++) {
    const near = i < 2170;
    const x = near ? rand() * 30 - 8 : rand() * 85 - 45;
    const z = near ? 6 - rand() * 34 : 8 - rand() * 56;
    const y = ground(x, z);
    if (y < 0.66 || (z < -12.53 && z > -22.95 && x > 4.7 && x < 16.81) || Math.hypot(x + 31, z + 37) < 3.3) continue;
    const d = margin(x, z);
    if (d < 0.025) continue;
    const patch = Math.sin(0.91 * x + 0.14 * z) + Math.cos(x * 0.51 + z * 0.91);
    const size = (0.185 + rand() * 0.236 + patch * 0.048) * Math.min(1, (d + 0.29) * 1.74);
    if (patch < -1.31 && rand() < 0.6) continue;
    plant(tufts, x, y, z, size);
    if (d > 0.53 && patch > 1.16 && rand() < 0.23) plant(blooms, x, y, z, size * 1.43);
    if (d > 1.26 && rand() < 0.038) plant(agaves, x, y, z, size * 2);
  }
  for (const [x, z, h] of [
    [3.35, 2.1, 1.23],
    [-2.8, 2.24, 0.93],
    [6.27, -1.88, 1.37],
    [10.6, -6.11, 1.54],
    [5, -7.3, 0.85],
    [-7.9, -2.6, 1.16],
    [-15, -7, 1.31],
    [3.41, -10.7, 0.81],
    [15.09, -9.24, 1.14],
    [8.14, 2.56, 1.19],
  ])
    bed(x, ground(x, z), z, h);
  for(const [x,z] of [[6,-11.67],[14.7,-12.16],[3.67,-13.76],[17.73,-13.7],[18.84,-16.47],[16.97,-21.62],[7.18,-9.75],[11.75,-6.47],[-2.53,-3.54],[1.58,-15.12],[-6.31,-2.41]]){
    for(let j=0;j<8;j++){
      const a=x+Math.cos(j*2.42)*Math.sqrt(j)*.42,c=z+Math.sin(j*2.42)*Math.sqrt(j)*.41;
      if (margin(a,c)>.56)bed(a,ground(a,c),c,.63+rand()*.44);
    }
  }
  function batch(list: T.Matrix4[], style: "grass" | "agave" | "flower") {
    const flower = style === "flower",
      grass = style === "grass";
    const pos: number[] = [],
      colors: number[] = [],
      indices: number[] = [];
    const color = new T.Color();
    const add = (p: V, c: string, k: number) => {
      pos.push(...p);
      colors.push(...color.set(c).multiplyScalar(k).toArray());
      return pos.length / 3 - 1;
    };
    const blades = grass ? 5 : flower ? 7 : 15,
      segments = grass ? 3 : 6;
    for (let j = 0; j < blades; j++) {
      const a = tau * (j * 0.618 + rand() * 0.11),
        dx = Math.cos(a),
        dz = Math.sin(a);
      const tilt = (j + 1) / blades;
      const len = (0.67 + rand() * 0.54) * (flower ? 0.59 : 1);
      const width = grass ? 0.212 : flower ? 0.147 : 0.173;
      const c = grass
        ? ["#77b840", "#bcda4b", "#72ac41", "#bedd57"][j % 4]
        : ["#407d1c", "#9bc42d", "#bfd32e", "#448638"][j % 4];
      for (let k = 0; k <= segments; k++) {
        const u = k / segments;
        const d = tilt * len * ((grass ? 0.24 : 0.04) + 0.69 * u ** 1.6);
        const y = len * (u - 0.56 * tilt * tilt * u * u * u);
        const w = width * (1 - u ** 1.6) * (0.71 + 0.47 * Math.sin(u * Math.PI));
        for (let l = 0; l < 2; l++) {
          const s = l * 2 - 1;
          const idx = add(
            [dx * d - dz * s * w, y, dz * d + dx * s * w],
            u < 0.23 ? "#388151" : c,
            (0.62 + u * 0.65) * (1 + 0.21 * s),
          );
          if (k && l) indices.push(idx - 3, idx - 1, idx, idx - 3, idx, idx - 2);
        }
      }
    }
    // Hibiscus faces tilt above the foliage, with a scarlet throat and gold stamens.
    if (flower)
      for (let f = 0; f < 3; f++) {
        const a = f * 2.4,
          dir = new T.Vector3(Math.sin(a), 0.74, Math.cos(a)).normalize();
        const right = new T.Vector3(Math.cos(a), 0, -Math.sin(a)),
          up = dir.clone().cross(right);
        const center = dir
          .clone()
          .multiplyScalar(0.19)
          .add(new T.Vector3(0, 0.31 + f * 0.087, 0));
        const petal = (ang: number, d: number, h: number): V =>
          center
            .clone()
            .addScaledVector(up, d * Math.sin(ang))
            .addScaledVector(right, d * Math.cos(ang))
            .addScaledVector(dir, h)
            .toArray();
        for (let k = 0; k < 5; k++) {
          const a = (k * tau) / 5,
            col = f === 1 ? "#fff7d3" : f===2?"#ffbb35":"#fc5764";
          const j = add(petal(0, 0, 0), "#950d28", 1);
          for (let i = 0; i <= 6; i++) {
            const u = i / 6;
            add(
              petal(a + (u - 0.5) * 1.49, 0.123 + 0.094 * Math.sin(Math.PI * u), 0.045 + 0.023 * Math.cos(12 * u)),
              col,
              1.06 + 0.23 * Math.sin(Math.PI * u),
            );
            if (i) indices.push(j, j + i, j + i + 1);
          }
          const n = add(petal(a, 0.018, 0.024), "#ffbf16", 1);
          add(petal(a + 0.9, 0.024, 0.028), "#ffba34", 1);
          add(petal(a + 0.23, 0.046, 0.119), "#ffe450", 1.3);
          indices.push(n, n + 1, n + 2);
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const mat = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true });
    mat.emissive.set(grass ? "#424c12" : "#342c0f");
    mat.customProgramCacheKey = () => style;
    mat.onBeforeCompile = (s) => {
      s.uniforms.time = clock;
      s.vertexShader =
        "uniform float time;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
     vec3 p=instanceMatrix[3].xyz;
     float phase=dot(p.xz,vec2(.94,.53));
     float gust=sin(phase-2.17*time+.51*sin(p.z*1.83-time));
     float flutter=sin(dot(p.xz,vec2(3.4,4.7))-4.3*time);
     float wind=(.53+.57*gust+.19*flutter)*position.y*position.y*${grass ? ".48" : flower ? ".18" : ".075"};
     transformed.xz+=vec2(dot(instanceMatrix[0].xz,vec2(.9,.35)),dot(instanceMatrix[2].xz,vec2(.9,.35)))*wind/length(instanceMatrix[0].xyz);
     transformed.y-=.23*abs(wind);
     vColor.rgb*=.94+.15*gust+.1*flutter;
     `,
        );
    };
    const m = new T.InstancedMesh(g, mat, list.length);
    list.forEach((v, i) => m.setMatrixAt(i, v));
    m.receiveShadow = true;
    m.castShadow = !grass;
    m.name = style;
    b.root.add(m);
  }
  batch(tufts, "grass");
  batch(agaves, "agave");
  batch(blooms, "flower");
}
