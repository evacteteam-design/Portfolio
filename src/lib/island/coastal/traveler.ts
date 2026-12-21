import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Build, tau, type Atlas } from "./art";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { clamp } from "./trails";

export async function loadTraveler(atlas: Atlas, modelUrl: string) {
  const gltf = await new GLTFLoader().loadAsync(modelUrl);
  const man = gltf.scene;
  const bounds = new T.Box3().setFromObject(man, true);
  man.scale.setScalar(1.83 / (bounds.max.y - bounds.min.y));
  man.updateMatrixWorld(true);
  man.traverse((o) => {
    if (o instanceof T.SkinnedMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      o.frustumCulled = false;
      const m = o.material as T.MeshStandardMaterial;
      m.normalScale.set(0.22, 0.22);
      m.roughness = 0.88;
      // Lift shadowed features while keeping the directional planes on the jacket.
      m.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
    float band=smoothstep(.08,.14,dot(normal,normalize(mat3(viewMatrix)*vec3(-.6,.8,.44))));
    vec3 toon=diffuseColor.rgb*mix(vec3(.66,.61,.67),vec3(1.19,1.14,1.06),band);
    outgoingLight=mix(outgoingLight,toon,.74);
    #include <opaque_fragment>
    `,
        );
      };
    }
  });
  // Each Mixamo bone has its own bind axes. Express rotations in the model's
  // rest space so the two sides keep their natural handedness.
  function joint(name: string) {
    const node = man.getObjectByName(name);
    if (!node) throw Error("Missing traveler joint " + name);
    const rest = node.quaternion.clone(),
      basis = node.getWorldQuaternion(new T.Quaternion()),
      inverse = basis.clone().invert();
    const delta = new T.Quaternion(),
      angles = new T.Euler();
    return (x: number, y = 0, z = 0) => {
      delta.setFromEuler(angles.set(x, y, z, "YXZ"));
      node.quaternion.copy(rest).multiply(inverse).multiply(delta).multiply(basis);
    };
  }
  // The back was occluded in the front-view reference used to rig the mesh.
  // Attach the leather flap, compass clasp and loose fabric ties to the spine.
  const bag = new T.Group();
  man.add(bag);
  const detail = new Build(bag, atlas);
  const leather = "#944520",
    tan = "#bc6831",
    brass = "#f5b75b",
    ink = "#3a221d";
  function strap(x: number, y: number, z: number, w: number, h: number, d: number, c: string) {
    detail.put(new RoundedBoxGeometry(w, h, d, 3, 0.006), [x, y, z], c);
  }
  strap(0, 0.724, -0.095, 0.184, 0.081, 0.069, leather);
  strap(0, 0.724, -0.102, 0.179, 0.072, 0.061, tan);
  for (const s of [-1, 1]) {
    strap(s * 0.054, 0.658, -0.122, 0.017, 0.143, 0.015, leather);
    strap(s * 0.054, 0.666, -0.132, 0.027, 0.022, 0.008, brass);
    strap(s * 0.054, 0.666, -0.137, 0.016, 0.012, 0.004, ink);
    for (let i = 0; i < 3; i++) detail.ball([s * 0.054, 0.636 - i * 0.014, -0.131], [0.002, 0.002, 0.002], ink);
  }
  detail.rod([0, 0.719, -0.132], [0, 0.719, -0.139], 0.021, brass, 0.021, undefined, 24);
  detail.rod([0, 0.719, -0.139], [0, 0.719, -0.14], 0.017, ink, 0.017, undefined, 24);
  for (let k = 0; k < 4; k++)
    detail.rod(
      [0, 0.719, -0.141],
      [Math.sin((k * tau) / 4) * 0.016, 0.719 + Math.cos((k * tau) / 4) * 0.016, -0.141],
      0.0048,
      brass,
      0.0001,
    );
  detail.ball([-0.094, 0.693, -0.099], [0.018, 0.016, 0.016], "#ee462c");
  detail.finish();
  const ties = [0, 1].map((i) => {
    const parts: T.Group[] = [];
    let parent = bag;
    for (let k = 0; k < 6 - i; k++) {
      const g = new T.Group();
      g.position.set(k ? 0 : -0.094, k ? -0.021 : 0.69, k ? 0 : -0.099);
      const ribbon = new T.Mesh(
        new T.BoxGeometry(0.017, 0.025, 0.004),
        new T.MeshLambertMaterial({ color: i ? "#d5472d" : "#ff5b39" }),
      );
      ribbon.position.y = -0.011;
      g.add(ribbon);
      parent.add(g);
      parts.push(g);
      parent = g;
    }
    return parts;
  });
  bag.position.set(0, -0.137, -0.028);
  man.getObjectByName("Spine1")!.attach(bag);
  const sides = ["Left", "Right"].map((side, i) => ({
    s: i ? -1 : 1,
    shoulder: joint(side + "Shoulder"),
    grip: ["Index", "Middle", "Ring", "Pinky", "Thumb"].map((name) =>
      [1, 2, 3].map((k) => joint(side + "Hand" + name + k)),
    ),
    arm: joint(side + "Arm"),
    elbow: joint(side + "ForeArm"),
    hand: joint(side + "Hand"),
    hip: joint(side + "UpLeg"),
    knee: joint(side + "Leg"),
    foot: joint(side + "Foot"),
    toe: joint(side + "ToeBase"),
  }));
  const hips = joint("Hips"),
    torso = joint("Spine"),
    chest = joint("Spine2"),
    head = joint("Head");
  const pelvis = man.getObjectByName("Hips")!,
    origin = pelvis.position.clone();
  let phase = 0,
    look = 0,
    strength = 0,
    pace = 0;
  return {
    man,
    animate: (time: number, travel: number, dt: number, glance = false, sit = 0) => {
      const speed = travel / Math.max(0.001, dt);
      strength = T.MathUtils.damp(strength, clamp(speed / 0.91), 17, dt);
      pace = T.MathUtils.damp(pace, clamp((speed - 2.03) / 2.42), 9, dt);
      ties.forEach((chain, j) =>
        chain.forEach((o, k) => {
          o.rotation.z = (k ? 0 : -0.82 + j * 0.31) + 0.148 * Math.sin(5 * time - k * 0.83 + j);
          o.rotation.x = (k ? 0.03 : 0.44 + 0.67 * strength) + 0.16 * Math.cos(time * 5.79 - k * 0.7);
        }),
      );
      const previous = phase;
      const length = 1.34 + 0.88 * pace;
      phase += (travel * tau) / length;
      look = T.MathUtils.damp(look, glance ? 1 : 0, 6, dt);
      const stride = Math.cos(phase) * strength,
        breath = Math.sin(time * 2.43);
      pelvis.position.copy(origin);
      pelvis.position.y += 0.0027 * breath - strength * (0.01 + 0.026 * Math.cos(phase) ** 2) + 0.007 * pace;
      pelvis.position.x += 0.009 * strength * Math.cos(phase);
      hips(0, -0.111 * stride, 0.027 * stride);
      torso(
        0.032 + 0.13 * pace + 0.088 * sit + 0.21 * Math.sin(Math.PI * sit),
        0.14 * stride - 0.29 * look,
        -0.033 * stride,
      );
      chest(0.009 * breath, 0.105 * stride - 0.29 * look, -0.008 * stride);
      head(
        -0.05 - 0.11 * pace + 0.018 * Math.cos(time * 1.28),
        -0.117 * stride +
          0.077 * Math.sin(time * 1.05) +
          sit * (0.33 * Math.sin(0.83 * time) + 0.18 * Math.cos(0.38 * time)) -
          look * (0.91 + 0.22 * Math.sin(time * 0.71)),
        0.019 * Math.sin(time * 1.45),
      );
      for (const { s, shoulder, grip, arm, elbow, hand, hip, knee, foot, toe } of sides) {
        // Alternate a planted foot moving back at ground speed with an eased swing.
        const u = (phase / tau + (s === 1 ? 0 : 0.5)) % 1;
        const contact = 0.52 - 0.19 * pace;
        const swing = clamp((u - contact) / (1 - contact));
        const lift = Math.sin(swing * Math.PI) * strength;
        const z =
          (u < contact ? 0.5 - u / contact : -0.5 + swing * swing * (3 - 2 * swing)) * length * contact * strength;
        const down = 0.738 - strength * (0.025 + 0.046 * Math.cos(phase) ** 2) - lift * (0.123 + 0.145 * pace);
        const angle = Math.acos(clamp(Math.hypot(z, down) / 0.738));
        const thigh = -Math.atan2(z, down) - angle;
        // Keep the shoe soles level as the pelvis lowers onto the thwart.
        const femur = T.MathUtils.lerp(thigh, -1.437 - 0.032 * s, sit);
        const bend = T.MathUtils.lerp(2 * angle, 1.515 + 0.021 * s, sit);
        hip(femur, (0.032 + 0.124 * sit) * s, -s * (0.028 + 0.058 * strength));
        knee(bend);
        foot(-femur - bend + lift * (0.49 + 0.37 * pace), 0.042 * s);
        toe(-0.26 * lift);
        const pump = s * stride * (0.44 + 0.276 * pace);
        shoulder(0.12 * pump, -0.031 * stride, 0.018 * breath * s);
        arm(0.335 - 0.635 * sit + pump + 0.011 * breath, s * 0.041, -s * (0.473 - 0.071 * strength));
        elbow(0.021 - 0.69 * sit - 0.14 * strength - 0.87 * pace + 0.063 * s * stride, 0, -s * 0.04);
        hand(0.077 + 0.28 * sit + 0.12 * Math.sin(phase - 0.52) * s * strength, 0.033 * s, -0.076 * s);
        grip.forEach((chain, j) =>
          chain.forEach((bend, k) => {
            const curl = (j === 4 ? 0.14 : 0.22 + 0.036 * j) * (0.91 + 0.72 * pace) * (k === 2 ? 0.66 : 1);
            bend(j === 4 ? curl : 0.035, 0, -s * curl);
          }),
        );
      }
      return Math.floor(previous / Math.PI) !== Math.floor(phase / Math.PI);
    },
  };
}
