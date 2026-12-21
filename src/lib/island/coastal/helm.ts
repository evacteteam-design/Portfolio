import * as T from "three";
import {
  dock,
  sailingFrame,
  steeringLane,
  rejoin,
  duration,
  landing,
  introTime,
  lagoon,
  shipwreck,
  type Mode,
} from "./voyage";
import { clamp, ramp, type Point } from "./trails";
import { cameraBlend } from "../world/encounters";
import { playBowWash, playCue } from "../game/audio";
import { shortestTurn } from "../game/movement";

const castOffTime = 2.25;
const crossingTime = duration - landing;
const { sin, cos } = Math;
export function helm(boat: T.Group, calm: boolean, notify: (m: Mode) => void) {
  const current = new T.Vector3(dock[0], 0, dock[1]),
    frame = {span: 14},
    aim = new T.Vector3();
  let mode: Mode = calm ? "walk" : "arrival",
    clock = 0,
    speed = 0,
    heading = 0,

    join = 0,
    source = current.clone(),
    entering = 0,
    manualView = false;
  let boarding = 0,
    departing = 0,
    settle = 0,
    wake = 0,
    turn = 0;
  const trail = new T.InstancedMesh(
    new T.SphereGeometry(1, 7, 5),
    new T.MeshBasicMaterial({ color: "#dbffff", transparent: true, opacity: 0.83, depthWrite: false }),
    112,
  );
  const drop = new T.Object3D();
  trail.frustumCulled = false;
  trail.renderOrder = 2;
  boat.add(trail);
  function change(to: Mode) {
    if (to === mode) return;
    entering = 0;
    manualView = false;
    mode = to;
    notify(to);
  }
  function start(to: "cruise" | "sail" | "return") {
    if (mode === "arrival" || transition()) return true;
    if (mode === "walk") {
      clock = 0;
      speed = 0;
      join = 0;
      boarding = calm ? 0 : crossingTime;
      departing = calm ? 0 : castOffTime;
      heading = calm ? -Math.PI : 0;
      if (calm) {
        // Skip the orbit in reduced motion, but still hand over in open water.
        clock = castOffTime;
        current.copy(sailingFrame(clock).at);
      }
      playCue("travel");
    } else if (to === "return" || (to === "cruise" && mode === "sail")) {
      const route = rejoin([current.x, current.z], to === "return");
      if (!Number.isFinite(route.length)) return false;
      source = current.clone();
      clock = route.time;
      settle = clock >= landing ? 1.29 : 0;
      join = route.length / 7;
      if (route.length < 0.03) join = 0;
      // Bring the stern into line before it reaches the gangway.
      if (settle > 0 && join > 0) join = Math.max(1.4, join + 0.7);
    }
    if (to === "sail") {
      settle = join = 0;
    }
    change(to);
    return true;
  }
  function finish() {
    change("walk");
    clock = 0;
    speed = boarding = departing = settle = turn = 0;
    heading = 0;
    current.set(dock[0], 0, dock[1]);
    join = 0;
  }
  function tick(
    time: number,
    dt: number,
    forward: number,
    right: number,
    aspect: number,
  ) {
    entering += dt;
    boarding = Math.max(0, boarding - dt);
    if (boarding > 0) dt = 0;
    if (mode !== "sail") turn = 0;
    if (
      mode === "arrival" ||
      ((mode === "cruise" || mode === "return") && !transition() && !settle && clock < landing)
    ) {
      if (Math.hypot(forward, right) > 0.14) {
        if (mode === "arrival") finish();
        else change("sail");
      }
    }
    const factor = 1 - Math.exp(-dt * 5.5);
    let land = 0;
    if (boarding > 0) {
      // Hold the boat still at the pier until the passenger is seated.
      land = boarding / crossingTime;
    } else if (departing > 0) {
      departing = Math.max(0, departing - dt);
      const t = castOffTime - departing;
      const frame = sailingFrame(t);
      current.copy(frame.at);
      // Ease sideways before the turn so the stern never sweeps the gangway.
      current.x -= 1.83 * ramp(0, 0.94, t) * (1 - ramp(1.17, castOffTime, t));
      heading = -Math.PI * ramp(0.32, castOffTime, t);
      speed = frame.speed;
      if (mode === "cruise") clock = t;
    } else if (mode === "arrival") {
      clock += dt;
      const u = ramp(0, introTime - crossingTime, clock);
      current.set(dock[0] - 8 * (1 - u) ** 2, 0, dock[1] + 26 * (1 - u));
      heading = 0.49 * (1 - u);
      speed = 6.11 * (1 - u);
      land = clamp(1 - (introTime - clock) / crossingTime);
      if (clock >= introTime) finish();
    } else if (mode === "sail") {
      speed = T.MathUtils.damp(speed, forward * (forward < 0 ? 3.5 : 9.4), 3, dt);
      turn = T.MathUtils.damp(turn, right, 10, dt);
      heading += dt * turn * (1.77 - 0.053 * Math.abs(speed));
      const x = current.x + sin(heading) * speed * dt,
        z = current.z - cos(heading) * speed * dt;
      if (steeringLane(x, z)) current.set(x, 0, z);
      else speed = 0;
    } else if (mode !== "walk") {
      const fast = mode === "return";
      if (join > 0) {
        const f = clamp(entering / join);
        const goal = sailingFrame(clock).at;
        const progress = settle > 0 ? f * (2 - f) : f;
        current.lerpVectors(source, goal, progress);
        speed = (source.distanceTo(goal) / join) * (settle > 0 ? 2 * (1 - f) : 1);
        const toward = Math.atan2(goal.x - source.x, source.z - goal.z);
        const desired = settle > 0 ? toward * (1 - ramp(0.12, 0.8, f)) : toward;
        heading += shortestTurn(desired - heading) * factor;
        if (f === 1) join = 0;
      } else if (settle > 0) {
        speed = 0;
        heading += shortestTurn(-heading) * (1 - Math.exp(-dt * 6));
        settle = Math.max(0, settle - dt);
      } else {
        clock += dt * (fast && clock < 49 ? 1.8 : 1);
        const frame = sailingFrame(clock);
        speed = frame.speed;
        current.copy(frame.at);
        const course = frame.yaw * (1 - ramp(landing - 1.26, landing - 0.33, clock));
        heading += shortestTurn(course - heading) * factor;
        land = clamp((clock - landing) / crossingTime);
        if (clock >= duration) {
          finish();
          playCue("discover");
        }
      }
    }
    const moving = clamp(speed / 6);
    wake += dt * (0.47 + moving * 0.41);
    boat.position.copy(current);
    boat.position.y = 0.039 * sin(time * 2.1);
    boat.rotation.set(
      0.027 * sin(time * 1.6) - 0.022 * moving,
      -heading,
      0.044 * sin(1.36 * time) - turn * 0.09 * moving,
      "YXZ",
    );
    trail.visible = speed > 0.31;
    if (trail.visible) {
      playBowWash(speed);
      for (let j = 0; j < trail.count; j++) {
        const u = (j / 112 + wake) % 1;
        const r = (0.015 + 0.056 * (1 - u)) * (0.65 + moving) * (0.78 + 0.2 * sin(j * 8));
        drop.scale.set(r, r * 0.65, r * 2.89);
        drop.position.set(
          (j % 2 ? -1 : 1) * (0.57 + 1.48 * u + 0.12 * sin(j * 3.41 + time)),
          0.082 + 0.112 * sin(Math.PI * u) ** 4 + 0.033 * sin(65 * u + j),
          -1.32 + u * 7,
        );
        drop.updateMatrix();
        trail.setMatrixAt(j, drop.matrix);
      }
      trail.instanceMatrix.needsUpdate = true;
    }
    if (mode === "walk") return { land: 1, aboard: false };
    // Frame the boat rather than steering the camera with the bow.
    // The two encounters expand the same orthographic view.
    const narrow=aspect<1;
    aim.copy(current);
    aim.y=1;
    frame.span=narrow?10.8:13.25;
    if(mode==="arrival") {
      const u=1-ramp(0,introTime-crossingTime,clock);
      aim.z-=u*3.5;
      frame.span+=u*10;
    } else if(mode==="cruise"&&!calm&&!manualView&&!join){
      const show=(start:number,duration:number,center:Point,height:number,span:number)=>{
        const t=clock-start;
        if(t<0 || t>duration)return;
        const blend=cameraBlend(t,duration);
        aim.x+=(center[0]-aim.x)*blend;
        aim.z+=(center[1]-aim.z)*blend;
        aim.y+=(height-aim.y)*blend;
        frame.span+=(span-frame.span)*blend;
      };
      show(6.25,6.6,lagoon,1,15);
      show(17,11,[current.x*.77,current.z*.77-4.6],1.3,30);
      show(33.1,10.6,[shipwreck[0]+3,shipwreck[1]],2.2,23);
      show(44,7,[current.x*.84,current.z*.84],1.3,24);
    }
    return { land, aboard: true, boarding: boarding > 0 };
  }
  function transition() {
    if (mode === "walk" || mode === "arrival") return null;
    if (boarding > 0) return "Boarding";
    if (departing > 0) return "Casting off";
    if (
      mode !== "sail" &&
      (!steeringLane(current.x, current.z) || (join === 0 && (settle > 0 || clock >= landing)))
    )
      return "Docking";
    return null;
  }
  return {
    get transition() {
      return transition();
    },
    start,
    finish,
    tick,
    frame,
    aim,
    current,
    get mode() {
      return mode as Mode;
    },
    get clock() {
      return mode === "cruise" && !join ? clock : -1;
    },
    drag(){manualView=true;},
  };
}
