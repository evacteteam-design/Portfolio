import * as THREE from "three";
import { fbm, type World } from "./world";

/**
 * Paints the planet's land field into an equirectangular texture.
 * R: land field (0.5 is the coastline), G: warm city-light glow near buildings, B: painted patch noise.
 */
export function createPlanetTexture(world: World, width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("2D canvas is not available");
  const image = context.createImageData(width, height);
  const data = image.data;
  for (let row = 0; row < height; row++) {
    const lat = (0.5 - (row + 0.5) / height) * Math.PI;
    const y = Math.sin(lat);
    const ring = Math.cos(lat);
    for (let col = 0; col < width; col++) {
      const phi = ((col + 0.5) / width - 0.5) * Math.PI * 2;
      const x = ring * Math.cos(phi);
      const z = ring * Math.sin(phi);
      const field = world.landField(x, y, z);
      const i = (row * width + col) * 4;
      data[i] = Math.round(field * 255);
      data[i + 1] = field > 0.5 ? Math.round(world.buildingGlow(x, y, z) * 255) : 0;
      data[i + 2] = Math.round(fbm(x * 14, y * 14, z * 14, 2) * 255);
      data[i + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = THREE.RepeatWrapping;
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}
