"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { playCue } from "@/lib/island/game/audio";
import type { telescopeShot } from "@/lib/island/arrival/camera";
import TelescopeSky, { type SkyTimeline } from "../telescope/TelescopeSky";

type Props = {
  scope: (progress: number) => ReturnType<typeof telescopeShot> | undefined;
  found: readonly string[];
  onFound: (id: string) => void;
  reducedMotion: boolean;
  onClose: () => void;
};

export default function IslandTelescope({ scope, reducedMotion, onClose, ...skills }: Props) {
  const timeline = useRef<SkyTimeline>({ progress: reducedMotion ? 1 : 0, ready: false, diameter: 0 });
  const [leaving, setLeaving] = useState(false);
  const [arrived, setArrived] = useState(reducedMotion);

  useLayoutEffect(() => {
    const shot = timeline.current;
    let frame = 0, last = 0, sounded = false;
    function advance(now: number) {
      const dt = last ? Math.min(.075, (now - last) / 1000) : 0;
      last = now;
      // Hold on the glass while the GPU prepares the field, with Escape still available.
      const p = reducedMotion ? Number(!leaving)
        : leaving ? Math.max(0, shot.progress - dt / 1.65)
        : Math.min(shot.ready ? 1 : .21, shot.progress + dt / 2.55);
      shot.progress = p;
      if (!reducedMotion) {
        const lens = scope(p);
        if (lens) {
          shot.center = lens.center;
          shot.diameter = lens.diameter;
        }
        if (!sounded && (leaving || p >= .22)) {
          playCue(leaving ? "scopeOut" : "scopeIn");
          sounded = true;
        }
      }
      if (leaving && !p) onClose();
      else if (!leaving && p === 1) setArrived(true);
      else frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [leaving, onClose, reducedMotion, scope]);

  useLayoutEffect(() => () => { scope(0); }, [scope]);
  return <TelescopeSky {...skills} backLabel="Back to island" timeline={timeline}
    reducedMotion={reducedMotion} active={arrived && !leaving} onClose={() => setLeaving(true)} />;
}
