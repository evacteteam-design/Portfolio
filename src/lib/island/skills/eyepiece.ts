import { MathUtils, Matrix4, PerspectiveCamera, Quaternion, Vector3 } from "three";
import { shortestTurn } from "../game/movement";
import { DIMS, FURNITURE } from "../house/house-layout";

export type ScopePhase = "cottage" | "entering" | "sky" | "leaving";
export type ScopeTimeline = { progress: number; ready: boolean; diameter: number };

// The small rear opening on the GLB is at (0, .716, .389) in model space.
// Extend it just past the uneven rim so the glass stays clear at macro range.
const scope = FURNITURE.telescope;
const up = new Vector3(0, 1, 0);
const scale = scope.height / DIMS.telescope.y;
export const axis = new Vector3(0, -.246, 1).normalize().applyAxisAngle(up, scope.rotation ?? 0);
export const lens = new Vector3(0, .716, .389).multiplyScalar(scale)
  .applyAxisAngle(up, scope.rotation ?? 0).add(new Vector3(...scope.position)).addScaledVector(axis, .055);
export const glassRadius = .066;

export function advanceScope(progress: number, entering: boolean, dt: number, ready: boolean) {
  const step = MathUtils.clamp(dt, 0, .05);
  // A slow module or shader load can hold the shot at the eyepiece, never on an empty sky.
  return entering ? Math.min(ready ? 1 : .43, progress + step / 3.8) : Math.max(0, progress - step / 2.85);
}

/** The arc stays on one side of the telescope axis. Keep the traveller in
 * the shot when they stand clear on the far side of that plane. */
export function travellerCoverage(player: Vector3, camera: Vector3, progress: number) {
  const side = (p: Vector3) => (p.x - lens.x) * axis.z - (p.z - lens.z) * axis.x;
  const offset = side(player);
  if (Math.abs(offset) > .7 && offset * side(camera) <= 0) return 1;
  return 1 - MathUtils.smootherstep(progress, .105, .235);
}

/** Sample one continuous path in either direction. The saved pose belongs to
 * this visit, so the player can enter from any camera angle or magnification. */
export function captureApproach(camera: PerspectiveCamera) {
  const position = camera.position.clone();
  const rotation = camera.quaternion.clone();
  const { near, fov } = camera;
  const start = position.clone().sub(lens);
  const distance = Math.max(.01, start.length());
  // Swing around the tube rather than flipping over the pole when the
  // starting view faces the front of the telescope.
  const yaw = Math.atan2(start.x, start.z);
  const turn = shortestTurn(Math.atan2(axis.x, axis.z) - yaw);
  const pitch = Math.atan2(start.y, Math.hypot(start.x, start.z));
  const elevation = Math.asin(axis.y);
  const arc = .38 + .18 * Math.abs(turn);
  const direction = new Vector3();
  // Ease out the original framing relative to the moving optical centre.
  // Interpolating from a fixed world rotation lets the lens drift off a narrow screen.
  const offset = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(position, lens, camera.up))
    .invert().multiply(rotation);
  const identity = new Quaternion();
  const framing = new Quaternion();

  return (progress: number, width: number, height: number) => {
    const align = MathUtils.smootherstep(progress, .015, .44);
    const dolly = MathUtils.smootherstep(progress, 0, .76);
    const shortSide = Math.min(width, height);
    const finalFov = 37;
    const focal = height / (2 * Math.tan(MathUtils.degToRad(finalFov / 2)));
    const end = 2 * glassRadius * focal / (.97 * shortSide);
    const radius = distance * Math.pow(end / distance, dolly);
    const lift = MathUtils.lerp(pitch, elevation, align) + arc * 4 * align * (1 - align);
    direction.setFromSphericalCoords(1, Math.max(.01, Math.PI / 2 - lift), yaw + turn * align);
    camera.position.copy(lens).addScaledVector(direction, radius);
    camera.lookAt(lens);
    camera.quaternion.multiply(framing.copy(offset).slerp(identity, MathUtils.smootherstep(progress, 0, .26)));
    camera.near = MathUtils.lerp(near, .009, align);
    camera.fov = MathUtils.lerp(fov, finalFov, align);
    if (progress <= 0) {
      camera.position.copy(position);
      camera.quaternion.copy(rotation);
    }
    camera.updateProjectionMatrix();
    // Once aligned, the DOM sky and world-space glass share this projected diameter.
    return 2 * glassRadius * focal / radius;
  };
}
