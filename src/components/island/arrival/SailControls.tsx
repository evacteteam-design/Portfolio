import {
  SkipForward,
  Anchor,
  Check,
  Pause,
  Play,
  Sailboat,
  Ship,
  ShipWheel,
  Volume2,
  VolumeX,
  Waves,
} from "lucide-react";
import { PortfolioLink, Stick } from "./Island";
import type { NavState } from "@/lib/island/arrival/voyage";
import type { mountJourney } from "@/lib/island/arrival/scene";
import type { RefObject } from "react";
import ui from "./story.module.css";
import css from "./arrival.module.css";

type Game = RefObject<ReturnType<typeof mountJourney> | null>;

export function SailControls({
  nav,
  game,
  sound,
  audio,
}: {
  nav: NavState;
  game: Game;
  sound: string;
  audio: { audible: boolean; toggle: () => void };
}) {
  const { helm, leg, paused, arrival } = nav,
    home = helm === "home" || leg === "dock",
    manual = helm === "manual";
  const pause = paused ? "Resume sailing" : "Pause sailing";
  const notice = paused
    ? "Sailing paused"
    : leg === "launch"
      ? "Leaving the pier"
      : leg === "pod"
        ? "A pod of dolphins leaps alongside the boat"
        : leg === "wreck"
          ? "A kraken rises from the sea and pulls the ghost ship under"
          : home
            ? arrival
              ? "Arriving at the pier"
              : "Returning to the pier"
            : nav.destination === "pod"
              ? "Sailing to the dolphins"
              : nav.destination === "wreck"
                ? "Sailing to the ghost ship"
                : "Steer with the arrow keys, WASD, or tap the water.";
  return (
    <>
      <span className="sr-only" role="status">
        {notice}
      </span>
      <div className={css.toolbar}>
        <div className={ui.left}>
          {arrival ? (
            <>
              <PortfolioLink />
              <button className={ui.island} onClick={() => game.current?.skipArrival()}>
                <SkipForward /> Skip to island
              </button>
            </>
          ) : (
            <button
              className={ui.island}
              onClick={() => (home ? game.current?.dock() : game.current?.helm("home"))}
            >
              <Anchor />
              {home ? "Dock now" : "Return to pier"}
            </button>
          )}
        </div>
        <div className={css.controls}>
          <button data-music="" aria-label={sound} title={sound} onClick={audio.toggle}>
            {audio.audible ? <Volume2 /> : <VolumeX />}
          </button>
          <button aria-label={pause} title={pause} onClick={() => game.current?.pauseSail()}>
            {paused ? <Play /> : <Pause />}
          </button>
        </div>
      </div>
      {paused && (
        <button className={ui.resume} onClick={() => game.current?.pauseSail()}>
          <Play size={18} /> Resume
        </button>
      )}
      {!paused && manual && leg === "open" && (
        <>
          <Stick stick={(v) => game.current?.stick(v)} />
          <div className={ui.sailTip}>Tap the water to sail · WASD or arrow keys to steer</div>
        </>
      )}
      {!arrival && !paused && leg !== "dock" && (
        <div className={ui.helm} data-manual={manual && leg === "open"}>
          {manual && leg === "open" && (
            <div className={ui.stations}>
              {(["pod", "wreck"] as const).map((id) => {
                const Icon = nav[id] ? Check : id === "pod" ? Waves : Ship;
                return (
                  <button
                    key={id}
                    aria-pressed={nav.destination === id}
                    onClick={() => game.current?.navigate(id)}
                  >
                    <Icon size={18} />
                    {id === "pod" ? "Dolphins" : "Ghost ship"}
                  </button>
                );
              })}
            </div>
          )}
          {manual ? (
            <button className={ui.auto} onClick={() => game.current?.helm("auto")}>
              <Sailboat size={18} />
              Auto sail
            </button>
          ) : (
            <button onClick={() => game.current?.helm("manual")}>
              <ShipWheel size={20} />
              Take the helm
            </button>
          )}
        </div>
      )}
    </>
  );
}
