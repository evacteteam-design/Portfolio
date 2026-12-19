import * as THREE from "three";
import { night } from "@/lib/island/world/night";

// The raised folds run downhill across each roof. Filter both edges at distant camera angles.
const roofPaint = /* glsl */ `
  float panel = vPaint.z / 0.68;
  float phase = fract(panel + 0.5) - 0.5;
  float aa = max(fwidth(panel), 0.006);
  float litEdge = 1.0 - smoothstep(0.018, 0.036 + aa, abs(phase + 0.025));
  float foldShadow = 1.0 - smoothstep(0.02, 0.055 + aa, abs(phase - 0.035));
  float wash = 0.035 * cos(panel * 6.28318);
  diffuseColor.rgb *= 1.0 + (wash + 0.35 * litEdge - 0.34 * foldShadow) * (1.0 - smoothstep(0.08, 0.48, aa));
`;

// World height keeps each course aligned across separate walls, corners and upper volumes.
const wallPaint = /* glsl */ `
  float board = vPaint.y / 0.42;
  float aa = max(fwidth(board), 0.005);
  float joint = abs(fract(board + 0.5) - 0.5);
  float groove = (1.0 - smoothstep(0.008, 0.025 + aa, joint)) * (1.0 - smoothstep(0.06, 0.38, aa));
  diffuseColor.rgb *= 1.0 - 0.18 * groove;
  if (vLining > 0.5) diffuseColor.rgb = mix(vec3(0.82, 0.81, 0.73), vec3(0.55, 0.70, 0.64), step(1.5, vLining));
`;

function paintedMaterial(color: string, paint: string, roughness: number) {
  const material = new THREE.MeshStandardMaterial({ color, roughness });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.dusk = night;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPaint; varying float vLining;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vPaint = (modelMatrix * vec4(position, 1.0)).xyz;
        // Box faces looking into the room get matte plaster; the exterior retains its siding.
        vLining = 0.0;
        if (abs(position.z) > 5.0 && position.z * normal.z < -4.9) vLining = 1.0;
        if (abs(position.x) > 8.5 && position.x * normal.x < -8.4) vLining = 1.0;
        if (abs(position.x - 3.0) < 0.12 && abs(normal.x) > 0.99) vLining = 2.0;`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPaint; varying float vLining;")
      .replace("#include <color_fragment>", `#include <color_fragment>\n${paint}`);
    if (paint === wallPaint) {
      shader.fragmentShader = "uniform float dusk;\n" + shader.fragmentShader.replace("#include <opaque_fragment>", `
        // Light spill from the eaves and porch, with no per-bulb scene lights.
        if (vPaint.z > -2.68 && vLining < .5) {
          float y = 4.12 - .25 * abs(cos(.55116 * vPaint.x));
          vec2 wire = vec2(mod(vPaint.x + .285, .57) - .285, vPaint.y - y);
          float shine = .82 * exp(-dot(wire, wire) * 21.) + .09 * exp(-abs(wire.y) * 2.3);
          vec2 door = vec2(vPaint.x * .53, (vPaint.y - 2.2) * .36);
          outgoingLight += vec3(1., .42, .12) * (shine + .32 * exp(-dot(door,door))) * dusk;
        }
        #include <opaque_fragment>`);
    }
  };
  material.customProgramCacheKey = () => `house-${color}-${roughness}`;
  return material;
}

export const roofMaterial = () => paintedMaterial("#7199a6", roofPaint, 0.68);
export const wallMaterial = () => paintedMaterial("#efd9bb", wallPaint, 0.9);
