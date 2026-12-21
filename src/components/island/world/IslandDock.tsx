"use client";
import { useMemo, useEffect } from "react";
import { DOCK, PIER_ROCK, deckHeight } from "@/lib/island/world/island-layout";
import { Clay, clayStock, cedar, cream, randomSequence } from "./clay";

function pier() {
  const g = new Clay(),
    rng = randomSequence(332);
  for (let j = 0; j < 19; j++) {
    const z = DOCK.minZ + (j + 0.5) * 0.5;
    const pitch = -Math.atan2(deckHeight(z + 0.25) - deckHeight(z - 0.25), 0.5);
    g.soft(
      ["#d99151", "#ecab65", "#db8d4a", "#d98842"][j % 4],
      0,
      deckHeight(z) - 0.126,
      z,
      2.88 + rng() * 0.12,
      0.236,
      0.52,
      pitch,
      0,
      rng() * 0.009,
    );
    for (const s of [-1, 1]) g.drum("#87442c", s * 1.08, deckHeight(z) - 0.003, z, 0.04, 0.042, 0.023, 8);
  }
  for (const s of [-1, 1]) {
    const x = s * 1.31;
    for (let j = 0; j < 5; j++) {
      const z = 20.9 + 2.075 * j,
        top = deckHeight(z) + 0.48;
      g.drum(cedar, x, top - 1.23, z, 0.153, 0.18, 2.41);
      g.drum("#dc9355", x, top - 0.033, z, 0.149, 0.15, 0.048);
      for (let k = 0; k < 3; k++) g.ring(cream, x, top - 0.124 - 0.063 * k, z, 0.158, 0.034, Math.PI / 2);
      if (j === 0 || j === 3)
        for (let k = 0; k < 12; k++) {
          const pt = (t: number): [number, number, number] => [
            x,
            deckHeight(z + t * 2.075) + 0.32 - 0.18 * Math.sin(t * Math.PI),
            z + t * 2.075,
          ];
          g.line("#f1c68b", 0.041, pt(k / 12), pt((k + 1) / 12));
        }
    }
  }
  g.oval("#ac785c", PIER_ROCK.x, 0.52, PIER_ROCK.z, 0.63, 0.234, 0.53);
  g.oval("#e9ab78", PIER_ROCK.x, 0.63, PIER_ROCK.z, 0.57, 0.137, 0.48);
  return { geometry: g.geometry(), material: clayStock().material };
}
export function IslandDock() {
  const art = useMemo(() => pier(), []);
  useEffect(
    () => () => {
      art.geometry.dispose();
      art.material.dispose();
    },
    [art],
  );
  return <mesh {...art} castShadow receiveShadow onUpdate={(obj) => obj.layers.enable(4)} />;
}
