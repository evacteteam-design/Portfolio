import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { TELESCOPE_LOVESEAT_POSITIONS } from "./house-layout";

export function paintSeatPart(shape: THREE.BufferGeometry, color: string) {
  const mesh = shape.index ? shape.toNonIndexed() : shape;
  if (mesh !== shape) shape.dispose();
  const colors = new Float32Array(mesh.getAttribute("position").count * 3);
  const tint = new THREE.Color(color);
  for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
  return mesh.setAttribute("color", new THREE.BufferAttribute(colors, 3));
}

type Point = [number, number, number];
const oak = "#bc865b";
const walnut = "#885b40";

// All four seats share a single draw call and stay in the cottage when other props stream in.
export function cottageSeating() {
  const parts: THREE.BufferGeometry[] = [];
  function seat(x: number, z: number, yaw = 0) {
    return (color: string, size: Point, at: Point, radius = .025, pitch = 0, roll = 0) => {
      const shape = new RoundedBoxGeometry(...size, radius > .065 ? 2 : 1, radius);
      shape.rotateX(pitch).rotateZ(roll).translate(...at).rotateY(yaw).translate(x, 0, z);
      parts.push(paintSeatPart(shape, color));
    };
  }

  function couch(position: Point, width: number, body: string, fabric: string, pillows: string[]) {
    const add = seat(...position);
    const arm = width / 2 - .11;
    const pad = (width - .44) / 2;
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        add(walnut, [.125, .2, .125], [side * (arm - .08), .1, end * .398]);
      }
      add(body, [.22, .64, 1.08], [side * arm, .565, 0], .084);
      add(fabric, [pad - .01, .24, .83], [side * pad / 2, .52, .125], .077);
      add(fabric, [pad - .008, .67, .23], [side * pad / 2, .906, -.234], .1, -.14);
    }
    add(oak, [width - .13, .09, .98], [0, .195, 0]);
    add(body, [width - .018, .22, 1.085], [0, .321, 0], .061);
    add(body, [width, .855, .235], [0, .795, -.425], .08);
    pillows.forEach((color, i) => {
      const side = i === 0 ? 1 : -1;
      add(color, [.46, .476, .2], [side * (arm - .38), .885, .047], .095, -.29, -.19 * side);
    });
  }

  couch([-5.6, -4.5, 0], 3, "#d2b89e", "#f0deca", ["#86c1b6", "#f2af95"]);
  couch(TELESCOPE_LOVESEAT_POSITIONS[0], 1.6, "#73a8a4", "#a7d3c8", ["#f5ab8b"]);
  couch(TELESCOPE_LOVESEAT_POSITIONS[1], 1.6, "#879ebf", "#b8ceec", ["#ffd28b"]);

  const chair = seat(.6, -3.15);
  for (const x of [-.335, .335]) {
    chair(oak, [.103, .55, .105], [x, .275, -.293]);
    chair(oak, [.103, 1.406, .105], [x, .703, .328]);
    chair(walnut, [.067, .073, .62], [x, .206, .01]);
  }
  chair(oak, [.882, .115, .834], [0, .5, 0], .048);
  chair("#a6d4c8", [.84, .165, .719], [0, .62, -.054], .076);
  chair(oak, [.863, .56, .122], [0, 1.176, .335], .058);
  chair("#83b9b0", [.76, .484, .169], [0, 1.17, .24], .077, .07);
  const seating = mergeGeometries(parts);
  parts.forEach(part => part.dispose());
  if (!seating) throw new Error("Could not assemble cottage seats");
  return seating;
}
