import { MathUtils, Matrix4, PerspectiveCamera, Quaternion, Vector3 } from "three";
import { shortestTurn } from "../game/movement";
import { DOCK, PIER_ROCK } from "./island-layout";

export type PierPhase = "walking" | "entering" | "watching" | "leaving";

export function pierFrame() {
  return { progress: 0, position: new Vector3(), step: 0, sit: 0, sky: 0 };
}
export type PierFrame = ReturnType<typeof pierFrame>;

const seat = new Vector3(PIER_ROCK.x, DOCK.deckY, PIER_ROCK.z);
const behind = Math.PI - .075;
const { lerp, smoothstep, smootherstep } = MathUtils;

export function walkingFov(aspect: number) {
  return 47 + 12 * (1 - smoothstep(aspect, .35, 1));
}

export function advancePier(progress: number, phase: PierPhase, dt: number, calm: boolean) {
  const step = MathUtils.clamp(dt, 0, .05);
  if (phase === "entering") return calm ? 1 : Math.min(1, progress + step / 5.2);
  if (phase === "leaving") return calm ? 0 : Math.max(0, progress - step / 4);
  return phase === "watching" ? 1 : 0;
}

/** One reversible camera rig. The walking controls and collision position stay
 * untouched while the actor steps onto the seat and the camera circles them. */
export function capturePierShot(camera: PerspectiveCamera, standing: Vector3) {
  const position = camera.position.clone();
  const rotation = camera.quaternion.clone();
  // Preserve the walking camera's pace offset, even if the phone rotates while seated.
  const fovOffset = camera.fov - walkingFov(camera.aspect);
  const origin = standing.clone();
  const pivot = origin.clone();
  pivot.y += 1.35;
  const offset = position.clone().sub(pivot);
  const radius = Math.hypot(offset.x, offset.z);
  const bearing = Math.atan2(offset.x, offset.z);
  const turn = shortestTurn(behind - bearing);
  const framing = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(position, pivot, camera.up))
    .invert().multiply(rotation);
  const residual = new Quaternion();
  let lastAspect = 0;
  const identity = new Quaternion();

  return (frame: PierFrame) => {
    const t = frame.progress;
    if (t === 1 && lastAspect === camera.aspect) return;
    lastAspect = t === 1 ? camera.aspect : 0;
    frame.step = smootherstep(t, .015, .205);
    frame.sit = smootherstep(t, .135, .265);
    frame.position.lerpVectors(origin, seat, frame.step);
    frame.sky = smootherstep(t, .52, .93);

    const portrait = 1 - smoothstep(camera.aspect, .42, 1);
    const orbit = smoothstep(t, 0, .71);
    const push = smootherstep(t, 0, .65);
    const tilt = smootherstep(t, .55, 1);
    const narrow = 1 - smoothstep(camera.aspect, .21, .46);
    const yaw = bearing + turn * orbit + (.114 * portrait + .052 * narrow) * tilt;
    const distance = lerp(radius, 5.1 + .55 * portrait, push) + (1.5 + .62 * portrait) * tilt;
    // Clear the moored boat on a low, westward approach before descending
    // to the seated traveller's eye level.
    const height = lerp(position.y, 2.12, push) + Math.sin(orbit * Math.PI) ** 2 * 1.35 - .7 * tilt;
    pivot.copy(frame.position);
    pivot.y += lerp(1.35, 1.02, frame.sit);
    camera.position.set(pivot.x + Math.sin(yaw) * distance, height, pivot.z + Math.cos(yaw) * distance);
    camera.lookAt(pivot);
    camera.quaternion.multiply(residual.copy(framing).slerp(identity, smootherstep(t, 0, .37)));
    // Keep the crescent and the seated silhouette on opposite sides of the frame.
    camera.rotateY((.135 - .095 * portrait - .019 * narrow) * tilt);
    camera.rotateX((.15 + .047 * portrait) * tilt);
    camera.fov = lerp(walkingFov(camera.aspect) + fovOffset, 38 + 8 * portrait, push) + 6 * tilt;
    if (t === 0) {
      camera.position.copy(position);
      camera.quaternion.copy(rotation);
    }
    camera.updateProjectionMatrix();
  };
}
