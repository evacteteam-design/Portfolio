"use client";

import type { QualitySettings } from "@/lib/pip/quality";
import { Clouds } from "./Clouds";
import { Planet } from "./Planet";
import { Buildings } from "./Buildings";
import { Creatures } from "./Creatures";
import { Sky, SunController } from "./Sky";
import { Trees } from "./Trees";

export function World({ settings, reducedMotion }: { settings: QualitySettings; reducedMotion: boolean }) {
  return (
    <>
      <SunController />
      <Sky starCount={settings.stars} />
      <Planet textureSize={settings.planetTexture} />
      <Trees count={settings.trees} />
      <Buildings />
      <Creatures />
      <Clouds high={settings.highClouds} low={settings.lowClouds} reducedMotion={reducedMotion} />
    </>
  );
}
