import * as THREE from "three";

const vertex = /* glsl */ `
attribute float aSize;
attribute float aAge;
attribute float aKind;
attribute float aSeed;
attribute vec3 aColor;
uniform float uScale;
varying float vAge;
varying float vKind;
varying float vSeed;
varying vec3 vColor;
void main() {
  vAge = aAge;
  vKind = aKind;
  vSeed = aSeed;
  vColor = aColor;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float grow = aKind < 0.5 ? (0.55 + aAge * 0.9) : (1.0 - aAge * aAge);
  gl_PointSize = max(0.0, aSize * grow * uScale / max(0.1, -mv.z));
  gl_Position = projectionMatrix * mv;
}
`;

const fragment = /* glsl */ `
varying float vAge;
varying float vKind;
varying float vSeed;
varying vec3 vColor;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float a;
  if (vKind < 0.5) {
    // Flat cartoon puff in three tones: hot core, color body and a deeper edge.
    float r = length(p);
    a = step(r, 1.0) * (1.0 - vAge * vAge * vAge);
    vec3 col = mix(vColor, vec3(1.0, 0.97, 0.92), step(r, 0.32));
    col = mix(col, vColor * vec3(0.72, 0.5, 0.95), step(0.8, r));
    gl_FragColor = vec4(col, a);
  } else {
    // Four-point sparkle.
    float c = cos(vSeed * 6.2831 + vAge * 2.0);
    float s = sin(vSeed * 6.2831 + vAge * 2.0);
    vec2 q = mat2(c, -s, s, c) * p;
    float star = pow(abs(q.x), 0.45) + pow(abs(q.y), 0.45);
    float core = step(length(p), 0.18);
    a = max(step(star, 1.0), core) * (1.0 - vAge * 0.6);
    vec3 col = mix(vColor, vec3(1.0), core);
    gl_FragColor = vec4(col * 1.7, a);
  }
  if (a < 0.02) discard;
  #include <colorspace_fragment>
}
`;

export const KIND_PUFF = 0;
export const KIND_SPARKLE = 1;

/** CPU particle pool rendered as one Points draw call. */
export class ParticleSystem {
  readonly points: THREE.Points;
  readonly uniforms = { uScale: { value: 600 } };
  private readonly capacity: number;
  private readonly position: Float32Array;
  private readonly velocity: Float32Array;
  private readonly life: Float32Array;
  private readonly age: Float32Array;
  private readonly size: Float32Array;
  private readonly kind: Float32Array;
  private readonly seed: Float32Array;
  private readonly color: Float32Array;
  private readonly geometry: THREE.BufferGeometry;
  private cursor = 0;
  private dirty = false;
  private maxActive: number;

  constructor(capacity = 700) {
    this.capacity = capacity;
    this.maxActive = capacity;
    this.position = new Float32Array(capacity * 3);
    this.velocity = new Float32Array(capacity * 3);
    this.life = new Float32Array(capacity);
    this.age = new Float32Array(capacity).fill(1);
    this.size = new Float32Array(capacity);
    this.kind = new Float32Array(capacity);
    this.seed = new Float32Array(capacity);
    this.color = new Float32Array(capacity * 3);
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute("position", new THREE.BufferAttribute(this.position, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute("aSize", new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute("aAge", new THREE.BufferAttribute(this.age, 1).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute("aKind", new THREE.BufferAttribute(this.kind, 1));
    this.geometry.setAttribute("aSeed", new THREE.BufferAttribute(this.seed, 1));
    this.geometry.setAttribute("aColor", new THREE.BufferAttribute(this.color, 3));
    const material = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    this.points = new THREE.Points(this.geometry, material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 10;
  }

  setBudget(maxActive: number) {
    this.maxActive = Math.min(this.capacity, Math.max(0, maxActive));
  }

  emit(
    x: number, y: number, z: number,
    vx: number, vy: number, vz: number,
    life: number, size: number, color: THREE.Color, kind = KIND_PUFF,
  ) {
    if (this.maxActive === 0) return;
    const i = this.cursor % this.maxActive;
    this.cursor = (i + 1) % this.maxActive;
    const i3 = i * 3;
    this.position[i3] = x; this.position[i3 + 1] = y; this.position[i3 + 2] = z;
    this.velocity[i3] = vx; this.velocity[i3 + 1] = vy; this.velocity[i3 + 2] = vz;
    this.life[i] = life;
    this.age[i] = 0;
    this.size[i] = size;
    this.kind[i] = kind;
    this.seed[i] = Math.random();
    this.color[i3] = color.r; this.color[i3 + 1] = color.g; this.color[i3 + 2] = color.b;
    this.dirty = true;
  }

  /** A ring of four-point sparkles flying outward from a point. */
  burst(origin: THREE.Vector3, count: number, speed: number, color: THREE.Color, spread = 1) {
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const s = speed * (0.45 + Math.random() * 0.75);
      this.emit(
        origin.x, origin.y, origin.z,
        Math.sin(phi) * Math.cos(theta) * s * spread, Math.cos(phi) * s * spread, Math.sin(phi) * Math.sin(theta) * s * spread,
        0.7 + Math.random() * 0.7, 0.9 + Math.random() * 0.9, color, KIND_SPARKLE,
      );
    }
  }

  update(dt: number, viewportHeight: number, fov: number) {
    this.uniforms.uScale.value = viewportHeight / (2 * Math.tan((fov * Math.PI) / 360));
    const drag = Math.exp(-dt * 1.6);
    for (let i = 0; i < this.capacity; i++) {
      if (this.age[i] >= 1) continue;
      this.age[i] += dt / this.life[i];
      if (this.age[i] >= 1) { this.age[i] = 1; this.size[i] = 0; continue; }
      const i3 = i * 3;
      this.velocity[i3] *= drag; this.velocity[i3 + 1] *= drag; this.velocity[i3 + 2] *= drag;
      this.position[i3] += this.velocity[i3] * dt;
      this.position[i3 + 1] += this.velocity[i3 + 1] * dt;
      this.position[i3 + 2] += this.velocity[i3 + 2] * dt;
    }
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.aAge.needsUpdate = true;
    this.geometry.attributes.aSize.needsUpdate = true;
    if (this.dirty) {
      this.geometry.attributes.aKind.needsUpdate = true;
      this.geometry.attributes.aSeed.needsUpdate = true;
      this.geometry.attributes.aColor.needsUpdate = true;
      this.dirty = false;
    }
  }

  dispose() {
    this.geometry.dispose();
    (this.points.material as THREE.Material).dispose();
  }
}

/** One pool shared by every effect in the scene. */
export const particles = new ParticleSystem();
