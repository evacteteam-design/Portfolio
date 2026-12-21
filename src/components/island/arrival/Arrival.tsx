"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Moon,
  Sun,
  Pause,
  Play,
  RotateCcw,
  Sailboat,
  SkipForward,
  Volume2,
  VolumeX,
  Map as MapIcon,
} from "lucide-react";
import { mountJourney } from "@/lib/island/arrival/scene";
import { chapters, isDecision, nextStop, start, type Visit, type Shot } from "@/lib/island/arrival/journey";
import { walks, hasWalk } from "@/lib/island/arrival/pathCamera";
import { places, stops, type Place } from "@/lib/island/arrival/walk";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useIslandMusic } from "@/lib/island/arrival/useIslandMusic";
import { Akhil } from "./Akhil";
import { SailControls } from "./SailControls";
import type { NavState } from "@/lib/island/arrival/voyage";
import { Decision } from "./Decision";
import { IslandControls, PlaceDialog, PortfolioLink, icons, type Popup } from "./Island";
import css from "./arrival.module.css";
import ui from "./story.module.css";

const Telescope = dynamic(() => import("./IslandTelescope"), { ssr: false });
export function Arrival() {
  const canvas = useRef<HTMLCanvasElement>(null),
    actor = useRef<HTMLButtonElement>(null),
    caption = useRef<HTMLParagraphElement>(null);
  const bar = useRef<HTMLDivElement>(null),
    pins = useRef<HTMLDivElement>(null);
  const game = useRef<ReturnType<typeof mountJourney> | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [state, setState] = useState<Visit>(() => start());
  const [panel, setPanel] = useState<Popup>(null),
    [near, setNear] = useState<Place | null>(null);
  const [nav, setNav] = useState<NavState | null>(null);
  const [boat, setBoat] = useState<"idle" | "loading" | "failed">("idle");
  async function embark(auto: boolean) {
    if (!game.current || boat === "loading") return;
    setBoat("loading");
    try {
      if (!(await game.current.embark(auto))) return;
      setPanel(null);
      setBoat("idle");
    } catch {
      setBoat("failed");
    }
  }
  const [sample, setSample] = useState(0);
  const [readingSample, setReadingSample] = useState(false);
  const scope = useCallback((progress: number) => game.current?.scope(progress), []);
  const leaveScope = useCallback(() => setPanel(null), []);
  const [found, setFound] = useState<string[]>([]);
  const calm = usePrefersReducedMotion();
  const audio = useIslandMusic();

  useEffect(() => {
    try {
      const player = mountJourney(
        {
          canvas: canvas.current!,
          actor: actor.current!,
          caption: caption.current!,
          bar: bar.current!,
          pins: pins.current!,
        },
        { visit: setState, near: setNear, arrive: setPanel, sailing: setNav, status: setStatus },
      );
      game.current = player;
      return () => {
        player.dispose();
        game.current = null;
      };
    } catch {
      queueMicrotask(() => setStatus("error"));
    }
  }, []);
  useEffect(() => {
    game.current?.block(!!panel);
  }, [panel]);

  const { shot, paused, free, complete, walking } = state,
    ready = status === "ready",
    exploring = shot === 6;
  const lightAction = state.night ? "Switch to day" : "Switch to night";
  const sound = audio.audible ? "Mute island music" : "Play island music";
  const onCard = !walking && isDecision(shot);
  const held = paused || (shot === 3 && readingSample);
  const play = held ? "Play tour" : "Pause tour";
  function change(id: Shot, fromIsland = false) {
    setPanel(null);
    setSample(0);
    setReadingSample(false);
    game.current?.block(false);
    game.current?.jump(id, fromIsland);
  }
  const explore = () => change(6, true);
  const next = () => {
    const target = nextStop(state);
    change(target.shot, target.free);
  };
  const go = (id: Place) => {
    setPanel(null);
    game.current?.block(false);
    game.current?.go(id);
  };
  const show = ready && !nav && (walking || shot < 3 || shot === 5 || exploring);
  const destination = walking && hasWalk(shot) ? walks[shot].name : null;

  return (
    <section className={css.arrival} aria-label="Drift by Akhil Vanga" data-shot={shot} data-scope={panel === "telescope"}>
      <canvas
        className={css.canvas}
        ref={canvas}
        role="img"
        aria-label={
          nav?.arrival
            ? "The voyage to Drift Island. Skip to island to start the design tour."
            : nav
              ? "Sailing around Drift Island. Use arrow keys, WASD or tap the water to steer."
              : destination
                ? "Walking to the " + destination
                : exploring
                  ? "Explore the island. Click to walk or use the arrow keys. Open Places for guided walks."
                  : chapters[shot as Exclude<Shot, 6>]
        }
      />
      <button
        ref={actor}
        className={css.actor}
        data-night={state.night}
        aria-label="Wave to Akhil"
        onClick={() => game.current?.greet()}
        hidden={!show}
      >
        <Akhil />
      </button>
      <div ref={pins} hidden={!exploring || !!nav} className={ui.pins}>
        {stops.map((id) => {
          const Icon = icons[id];
          return (
            <button key={id} aria-label={"Walk to " + places[id].label} onClick={() => go(id)}>
              <Icon size={18} />
              <span>{places[id].label}</span>
            </button>
          );
        })}
      </div>
      <div className={css.caption} hidden={shot !== 0 || !!nav} aria-live="polite">
        <p ref={caption}>Hi, I’m Akhil.</p>
      </div>
      {destination && !nav && (
        <div className={ui.journey}>
          <span role="status">{shot === 4 ? "Back to the pier" : chapters[shot as 1 | 2 | 3]}</span>
          <button onClick={() => game.current?.skipWalk()}>
            <SkipForward size={16} /> Skip walk
          </button>
        </div>
      )}
      {ready && !nav && !walking && (
        <div key={shot} className={ui.story}>
          {isDecision(shot) && (
            <Decision
              state={state}
              next={next}
              select={(i) => game.current?.select(i)}
              reveal={() => game.current?.reveal()}
            />
          )}
          {shot === 3 && (
            <section className={ui.desk}>
              <h1>UX Architect</h1>
              <p>
                I built this tool to turn a rough idea into a UX brief. Pick an idea to see the first three
                screens.
              </p>
              <div className={ui.samples}>
                {["Find a dog walker", "Finish a project"].map((text, i) => (
                  <button
                    key={text}
                    aria-pressed={sample === i}
                    onClick={() => {
                      game.current?.trySample(i);
                      setSample(i);
                      setReadingSample(true);
                    }}
                  >
                    {text}
                  </button>
                ))}
              </div>
              <span className="sr-only" aria-live="polite">
                {sample === 1
                  ? "Pick a task, set a timer, see progress."
                  : "Find a walk, meet a walker, book a time."}
              </span>
              <div className={ui.row}>
                <a
                  className={ui.read}
                  href="/ux-architect#start-brief"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Try the live tool <ArrowUpRight size={17} />
                </a>
                <button className={ui.primary} onClick={next}>
                  {free ? "Back to island" : "Continue"} <ArrowRight size={18} />
                </button>
              </div>
            </section>
          )}
          {shot === 4 && !free && (
            <div className={ui.sunset} data-paused={paused}>
              <p>After 12 years in design, I still make things just to see if I can. Like this island.</p>
              {paused && (
                <button className={ui.primary} onClick={next}>
                  Continue <ArrowRight size={18} />
                </button>
              )}
            </div>
          )}
          {shot === 5 && (
            <div className={ui.finale}>
              <h1>Thanks for stopping by.</h1>
              <div>
                <Link className={ui.primary} href="/#work">
                  View my work <ArrowRight size={18} />
                </Link>
                <Link className={ui.secondary} href="/#contact">
                  Get in touch
                </Link>
              </div>
              <div className={ui.after}>
                <button className={ui.keep} onClick={explore}>
                  Keep exploring <ArrowRight size={17} />
                </button>
                <button className={ui.keep} onClick={() => setPanel("pier")}>
                  <Sailboat size={18} /> Set sail
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      {nav && <SailControls game={game} nav={nav} sound={sound} audio={audio} />}
      {!nav && exploring && (
        <IslandControls open={setPanel} near={near} stick={(v) => game.current?.stick(v)} />
      )}
      {!nav && (
        <div className={css.toolbar} data-decision={onCard}>
          <div className={ui.left}>
            <PortfolioLink />
            {status === "loading" && (
              <button className={ui.island} onClick={() => game.current?.skipArrival()}>
                Skip to island
              </button>
            )}
            {ready && !exploring && shot !== 5 && (
              <button className={ui.island} onClick={explore}>
                <MapIcon /> {free ? (shot === 4 ? "Back to island" : "Island") : "Explore"}
              </button>
            )}
          </div>
          {ready && (
            <div className={css.controls}>
              {exploring && free && (
                <button
                  className={css.light}
                  title={lightAction}
                  aria-label={lightAction}
                  onClick={() => game.current?.toggleLight()}
                >
                  {state.night ? <Sun /> : <Moon />}
                  <span>{state.night ? "Day" : "Night"}</span>
                </button>
              )}
              <button data-music="" aria-label={sound} title={sound} onClick={audio.toggle}>
                {audio.audible ? <Volume2 /> : <VolumeX />}
              </button>
              {!free && !complete && !onCard && (
                <button
                  title={play}
                  aria-label={play}
                  onClick={() => {
                    setReadingSample(false);
                    game.current?.toggle();
                  }}
                >
                  {held ? <Play /> : <Pause />}
                </button>
              )}
              <button
                title="Replay tour"
                aria-label="Replay tour"
                onClick={() => {
                  setReadingSample(false);
                  setSample(0);
                  game.current?.arrive();
                }}
              >
                <RotateCcw />
              </button>
            </div>
          )}
        </div>
      )}
      {!nav && !free && shot === 0 && paused && (
        <button className={ui.begin} onClick={next}>
          See my decisions <ArrowRight size={17} />
        </button>
      )}
      {audio.failed && (
        <p className={css.warning} role="status">
          Music couldn’t start. Tap the sound button to retry.
        </p>
      )}
      <div hidden={nav ? !nav.arrival : free || complete} className={ui.track}>
        <div ref={bar} />
      </div>
      {!ready && (
        <div className={css.load} role="status">
          {status === "error" ? (
            <>
              The island couldn’t load. <button onClick={() => window.location.reload()}>Try again</button>
            </>
          ) : (
            "Arriving at Drift…"
          )}
        </div>
      )}
      {panel && panel !== "telescope" && (
        <PlaceDialog
          loading={boat === "loading"}
          fail={boat === "failed"}
          embark={embark}
          panel={panel}
          open={(nextPanel) => {
            if (panel === "pier" && !nextPanel) {
              if (boat === "loading") game.current?.cancelEmbark();
              setBoat("idle");
            }
            setPanel(nextPanel);
          }}
          go={go}
          jump={(id) => change(id, true)}
        />
      )}
      {panel === "telescope" && (
        <Telescope
          scope={scope}
          found={found}
          onFound={(id) => setFound((old) => (old.includes(id) ? old : [...old, id]))}
          onClose={leaveScope}
          reducedMotion={calm}
        />
      )}
    </section>
  );
}
