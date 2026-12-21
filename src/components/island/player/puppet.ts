import { Clay, cream, cedar, teal, honey, ink, clayStock } from "../world/clay";
const skin = "#c67a4b",
  boot = "#713521",
  jacket = "#ffb21e",
  hair = "#502819";
const { sin, cos } = Math;
export function sculptTraveller() {
  const head = new Clay(),
    torso = new Clay(),
    arm = new Clay(),
    leg = new Clay(),
    shin = new Clay();
  head.oval(skin, 0, 0, 0.022, 0.336, 0.328, 0.326);
  head.bead(hair, 0, 0.079, -0.076, 0.387, 0.335, 0.327);
  head.bead(skin, 0, -0.055, 0.341, 0.054, 0.047, 0.043);
  for (const s of [-1, 1]) {
    head.bead(skin, s * 0.322, -0.034, 0, 0.076, 0.092, 0.066);
    head.bead(ink, 0.131 * s, -0.006, 0.317, 0.031, 0.052, 0.024);
    head.bead(cream, 0.126 * s, 0.018, 0.339, 0.011);
    head.oval(hair, s * 0.135, 0.084, 0.333, 0.061, 0.013, 0.016, 0, 0, 0.09 * s);
    head.bead("#be563a", 0.201 * s, -0.073, 0.272, 0.041, 0.023, 0.018);
  }
  for (let k = 0; k < 7; k++) {
    const a = k * 0.21 - 0.735,
      b = a + 0.21;
    head.line(
      "#713521",
      0.01,
      [0.092 * sin(a), -0.108 - 0.046 * cos(a), 0.334],
      [0.092 * sin(b), -0.108 - 0.046 * cos(b), 0.334],
    );
  }
  for (let k = 0; k < 19; k++) {
    const a = 2.4 * k,
      r = k < 12 ? 0.293 : 0.196;
    head.oval(
      [hair, "#6d3921", "#5d2b1b"][k % 3],
      r * sin(a),
      (k < 12 ? 0.15 : 0.275) + 0.056 * sin(k * 3.44),
      r * cos(a) - 0.04,
      0.128,
      0.177,
      0.136,
      0.22,
      a,
      0.67,
    );
  }
  torso.oval(jacket, 0, 0.211, 0, 0.297, 0.35, 0.244);
  torso.oval("#ff9613", 0, 0.029, 0, 0.293, 0.113, 0.239);
  torso.oval("#ffc32e", 0, 0.48, -0.04, 0.34, 0.122, 0.311);
  torso.oval("#ea8420", 0, 0.426, -0.109, 0.331, 0.115, 0.247);
  torso.line("#e07310", 0.014, [0, 0, 0.194], [0, 0.47, 0.216]);
  torso.soft(teal, 0, 0.23, -0.262, 0.478, 0.52, 0.255);
  torso.soft("#0ba6a0", 0, 0.318, -0.346, 0.463, 0.213, 0.14);
  torso.line(cream, 0.073, [-0.246, 0.017, -0.329], [0.246, 0.017, -0.329], 16);
  torso.bead(cream, 0.25, 0.017, -0.33, 0.031, 0.073, 0.074);
  torso.bead(cream, -0.25, 0.017, -0.33, 0.031, 0.073, 0.074);
  for (const s of [-1, 1]) {
    torso.soft(cedar, s * 0.146, 0.17, -0.412, 0.051, 0.25, 0.039);
    torso.soft(honey, s * 0.146, 0.2, -0.438, 0.082, 0.065, 0.025);
    torso.ring(cedar, s * 0.147, 0.016, -0.329, 0.076, 0.014, 0, Math.PI / 2, 12);
    torso.line("#13585a", 0.036, [0.184 * s, 0.476, 0.153], [0.228 * s, 0.09, 0.132]);
  }
  torso.bead("#633f32", 0, -0.045, 0, 0.254, 0.13, 0.196);
  arm.oval(jacket, 0, -0.18, 0, 0.102, 0.248, 0.119, -0.12);
  arm.bead("#e8861d", 0, -0.348, 0.042, 0.097, 0.066, 0.102);
  arm.oval(skin, 0, -0.41, 0.051, 0.088, 0.103, 0.083);
  leg.oval("#694937", 0, -0.124, 0, 0.137, 0.209, 0.153);
  leg.drum("#906140", 0, -0.242, 0, 0.144, 0.141, 0.088);
  shin.bead(skin, 0, -0.076, 0, 0.093, 0.135, 0.095);
  shin.drum(cream, 0, -0.13, 0, 0.099, 0.103, 0.107);
  shin.oval(boot, 0, -0.216, 0.038, 0.125, 0.132, 0.178);
  shin.soft("#493028", 0, -0.296, 0.048, 0.251, 0.065, 0.338);
  shin.bead("#ad5426", 0, -0.162, 0, 0.126, 0.043, 0.127);
  const mat = clayStock().material;
  mat.transparent = true;
  return {
    head: head.geometry(),
    torso: torso.geometry(),
    arm: arm.geometry(),
    leg: leg.geometry(),
    shin: shin.geometry(),
    mat,
  };
}
