import * as T from "three";
import { shortestTurn } from "../game/movement";
import { ramp, type Point } from "./trails";

// One reversible path. The pelvis follows the boat until weight has
// transferred to the fixed gangway. Shore positions are in world space.
export function crossing(boat: T.Group, shore: Point, land: number, boarding: boolean, shoreYaw: number) {
  const sit = 1 - ramp(0.016, 0.211, land);
  const step = ramp(0.285, 0.51, land);
  const transfer = ramp(0.373, 0.51, land);
  const cross = ramp(0.47, 0.739, land);
  const walk = ramp(0.694, 0.979, land);
  const foot = new T.Vector3(
    -0.16 + 1.035 * step,
    0.168 - 0.341 * sit + 0.434 * ramp(0.307, 0.456, land),
    0.711 + 0.373 * sit,
  );
  foot.applyQuaternion(boat.quaternion).add(boat.position);
  foot.lerp(new T.Vector3(-2.434, 0.54, 11.491), transfer);
  foot.x += 1.623 * cross;
  foot.x += (shore[0] + 0.811) * walk;
  foot.z += (shore[1] - 11.491) * walk;

  const across = boarding ? Math.PI * 1.5 : Math.PI * 0.5;
  let facing = Math.PI + (across - Math.PI) * ramp(0.17, 0.314, land);
  const path = Math.atan2(shore[0] + 0.811, shore[1] - 11.491) + (boarding ? Math.PI : 0);
  facing += shortestTurn(path - across) * ramp(0.632, 0.794, land);
  facing += shortestTurn(shoreYaw - facing) * ramp(0.917, 1, land);
  const axis = new T.Vector3(0, 1, 0);
  const rotation = boat.quaternion.clone().slerp(new T.Quaternion(), transfer);
  rotation.multiply(new T.Quaternion().setFromAxisAngle(axis, facing));
  const distance = 1.035 * step + 1.623 * cross + Math.hypot(shore[0] + 0.811, shore[1] - 11.491) * walk;
  return { foot, rotation, sit, distance };
}
