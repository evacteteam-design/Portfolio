import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  getMusicState,
  releaseAudio,
  setMusic,
  subscribeMusic,
  syncAudioVisibility,
} from "@/lib/island/game/audio";

export function useIslandMusic() {
  const status = useSyncExternalStore(subscribeMusic, getMusicState, () => "off" as const);
  const wanted = useRef(true),
    active = useRef(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    active.current = true;
    // A portfolio visitor already started playback with the entry button.
    // A direct visit may have to wait for a trusted browser gesture.
    if (getMusicState() === "off" && wanted.current) void setMusic(true).catch(() => {});
    const resume = (e: Event) => {
      if (
        !wanted.current ||
        getMusicState() === "on" ||
        (e.target instanceof Element && e.target.closest("[data-music]"))
      )
        return;
      void setMusic(true).catch(() => {
        if (active.current) setFailed(true);
      });
    };
    document.addEventListener("pointerdown", resume, true);
    document.addEventListener("keydown", resume, true);
    document.addEventListener("visibilitychange", syncAudioVisibility);
    return () => {
      active.current = false;
      document.removeEventListener("pointerdown", resume, true);
      document.removeEventListener("keydown", resume, true);
      document.removeEventListener("visibilitychange", syncAudioVisibility);
      queueMicrotask(() => {
        if (!active.current) releaseAudio();
      });
    };
  }, []);
  const toggle = () => {
    wanted.current = status !== "on";
    setFailed(false);
    void setMusic(wanted.current).catch(() => setFailed(true));
  };
  return { audible: status === "on", toggle, failed };
}
