"use client";

import { MODEL } from "@/lib/island/assets";
import { useMemo, type RefObject } from "react";
import type { Vector3 } from "three";
import { generateBeachProps, generateFlora } from "@/lib/island/world/island-layout";
import { InstancedModel } from "./InstancedModel";

const FLORA = MODEL.flora;

export function IslandFlora({ reducedMotion, onStatus, player }: {
  player: RefObject<Vector3>;
  reducedMotion: boolean;
  onStatus: (url: string, failed: boolean) => void;
}) {
  const layout = useMemo(() => generateFlora(), []);
  const beach = useMemo(() => generateBeachProps(), []);
  const shells = useMemo(() => beach.filter((prop) => prop.kind === "shell"), [beach]);
  const rocks = useMemo(() => beach.filter((prop) => prop.kind === "rock"), [beach]);
  return <>
    <InstancedModel url={FLORA.grass} player={player} nearUrl={FLORA.grassNear} spots={layout.grass} height={0.5} sink={0.1} maxDistance={34} sway={0.07} reducedMotion={reducedMotion} onStatus={onStatus} />
    <InstancedModel url={FLORA.flowers} player={player} nearUrl={FLORA.flowersNear} spots={layout.flowers} height={0.6} sink={0.06} maxDistance={42} sway={0.05} reducedMotion={reducedMotion} onStatus={onStatus} />
    <InstancedModel url={FLORA.fern} player={player} nearUrl={FLORA.fernNear} spots={layout.ferns} height={0.85} sink={0.08} maxDistance={46} sway={0.04} reducedMotion={reducedMotion} onStatus={onStatus} />
    <InstancedModel url={FLORA.bush} player={player} nearUrl={FLORA.bushNear} spots={layout.bushes} height={1.1} sink={0.1} reducedMotion={reducedMotion} onStatus={onStatus} />
    <InstancedModel url={FLORA.shell} spots={shells} height={0.28} sink={0.03} chunk={30} maxDistance={40} reducedMotion={reducedMotion} onStatus={onStatus} />
    <InstancedModel url={FLORA.rock} spots={rocks} height={0.4} sink={0.08} chunk={30} maxDistance={50} reducedMotion={reducedMotion} onStatus={onStatus} />
  </>;
}
