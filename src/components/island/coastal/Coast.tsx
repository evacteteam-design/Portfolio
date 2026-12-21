"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  Sailboat,
  Anchor,
  ShipWheel,
  ArrowLeft,
  ArrowUpRight,
  Map as MapIcon,
  Volume2,
  VolumeX,
  X,
  ScanFace,
  House,
  Footprints,
  CircleHelp,
  BookOpen,
  Navigation,
} from "lucide-react";
import type { Mode } from "@/lib/island/coastal/voyage";
import type { CoastArt, CoastGame } from "@/lib/island/coastal/game";
import {
  releaseAudio,
  setMusic,
  syncAudioVisibility,
  subscribeMusic,
  getMusicState,
  playCue,
} from "@/lib/island/game/audio";
import type { Point, Place } from "@/lib/island/coastal/trails";
import Link from "next/link";
import dynamic from "next/dynamic";
import { interpret, type HouseSettings } from "@/lib/island/coastal/assistant";
import {TrailMap} from "./TrailMap";
const Telescope = dynamic(() => import("../telescope/TelescopeSky"), { ssr: false });
import { projects } from "@/content/projects";
import css from "./coast.module.css";

type Panel = "home" | "scope" | "help" | "map" | "cottage" | "lighthouse" | "desk" | "books" | "approach";
const names = {
  home: "Cottage",
  scope: "Telescope",
  cottage: "Seaside cottage",
  lighthouse: "Lighthouse",
  pier: "South pier",
  desk: "Design desk",
  books: "Reading corner",
  garden: "Flower garden",
  approach: "How I work",
  map: "Island trails",
  help: "How to explore",
};
const descriptions = {
  scope: "Explore my skills",
  cottage: "Meet Akhil and explore my work",
  lighthouse: "Why I built Drift",
  pier: "Sail the coast or take a guided trip",
  desk: "CCS+ Trade Center",
  books: "Axiom CI",
  garden: "Visit the garden",
};
const chapters = ["cottage", "desk", "books", "approach"] as const;
const titles = {
  ...names,
  cottage: "Hi, I’m Akhil.",
  desk: "CCS+ Trade Center",
  books: "Axiom CI",
  lighthouse: "Why I built Drift",
};
export default function Coast({ art }: { art: CoastArt }) {
  const [welcome, setWelcome] = useState(true),
    [mode, setMode] = useState<Mode>("arrival");
  const [transition, setTransition] = useState<string | null>(null);
  const onFoot = mode === "walk";
  const [house, setHouse] = useState<HouseSettings>({ mode: "day", lights: "auto" });
  const [request, setRequest] = useState(""),
    [reply, setReply] = useState("");
  const [found, setFound] = useState<string[]>([]);
  const timeline = useRef({ progress: 1, ready: true, diameter: 0 });
  const scene = useRef<CoastGame | null>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const [panel, setPanel] = useState<Panel | null>(null),
    [music, toggle] = useState(false),
    [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [tip, setTip] = useState(true),
    [destination, setDestination] = useState<Place | null>(null),
    [near, setNear] = useState<Place | null>(null);
  const [message, setMessage] = useState(""),
    [portrait, setPortrait] = useState(false),
    [position, setPosition] = useState<Point>([0, 12.7]);
  useEffect(() => {
    const ctrl = new AbortController();
    const unbind = subscribeMusic(() => toggle(getMusicState() === "on"));
    document.addEventListener("visibilitychange", syncAudioVisibility, { signal: ctrl.signal });
    let failed = false;
    const error = () => {
      failed = true;
      if (!ctrl.signal.aborted) setStatus("error");
    };
    import("@/lib/island/coastal/game")
      .then(async ({ openCoast }) => {
        if (!canvas.current || ctrl.signal.aborted) return;
        const game = await openCoast(canvas.current, ctrl.signal, art, {
          mode: setMode,
          transition: setTransition,
          failed: error,
          moved: () => setTip(false),
          arrived: setNear,
          guiding: setDestination,
          message: setMessage,
        });
        if (!game || ctrl.signal.aborted || failed) return;
        scene.current = game;
        setStatus("ready");
      })
      .catch((e) => {
        console.error(e);
        error();
      });
    return () => {
      ctrl.abort();
      scene.current = null;
      unbind();
      releaseAudio();
    };
  }, [art]);
  useEffect(() => {
    scene.current?.pause(!!panel || welcome);
    if (panel && panel !== "scope") {
      const sheet = dialog.current;
      if (sheet) {
        sheet.showModal();
        sheet.scrollTop = 0;
        sheet.querySelector<HTMLHeadingElement>("h2")?.focus({ preventScroll: true });
      }
    } else dialog.current?.close();
  }, [panel, welcome, status]);
  useEffect(() => {
    if (!message) return;
    const timeout = setTimeout(() => setMessage(""), 3900);
    return () => clearTimeout(timeout);
  }, [message]);
  function open(p: Panel) {
    if (!scene.current) return;
    setPosition(scene.current.position());
    setPanel(p);
    playCue("focus");
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || panel || welcome) return;
      if (!onFoot) {
        if (e.code === "Escape" && mode === "arrival") scene.current?.skip();
        if (e.key === "?") open("help");
        return;
      }
      if (e.code === "KeyM") open("map");
      if (e.code === "KeyE" && near && !destination) {
        if (near === "pier") {
          setPortrait(false);
          scene.current?.sail("sail");
        } else open(near as Panel);
      }
      if (e.key === "?") open("help");
      if (e.key === "Escape" && portrait) {
        scene.current?.follow();
        setPortrait(false);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [panel, near, destination, portrait, welcome, mode, onFoot]);
  function walk(p: Place) {
    setPanel(null);
    setPortrait(false);
    scene.current?.navigate(p);
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const { x, y, width: w, height: h } = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - x - w / 2,
      dz = e.clientY - y - h / 2,
      k = Math.max(1, Math.hypot(dx, dz) / 36);
    e.currentTarget.style.setProperty("--dx", dx / k + "px");
    e.currentTarget.style.setProperty("--dy", dz / k + "px");
    scene.current?.steer(dx / 36, dz / 36);
  }
  function configure(change: Partial<HouseSettings>) {
    const next = { ...house, ...change };
    scene.current?.configure(next);
    setHouse(next);
    playCue("focus");
  }
  function instruct() {
    const intent = interpret(request);
    if (!intent) {
      setReply("Try “sunset”, “lights on” or “take me to the telescope”.");
      return;
    }
    setRequest("");
    setReply("");
    switch (intent) {
      case "sunset":
      case "day":
        configure({mode:intent});break;
      case "light":
      case "dark":
        configure({ lights: intent === "light" ? "on" : "off" });
        break;
      case "audio":
      case "mute":
        void setMusic(intent === "audio").catch(() => setMessage("Audio is unavailable."));
        break;
      case "portfolio":
        open("cottage");
        return;
      default:
        walk(intent);
        return;
    }
    setPanel(null);
  }
  const chapter = chapters.findIndex((name) => name === panel);
  const project = panel === "desk" ? projects[0] : panel === "books" ? projects[1] : null;
  const sail = (to: "sail" | "return" | "cruise") => {
    setPortrait(false);
    scene.current?.sail(to);
  };
  const busy = status !== "ready";
  return (
    <div className={css.coast}>
      <canvas
        ref={canvas}
        aria-label="Explore Drift Island. Walk with W A S D or arrow keys, drag to look around or open Trails for guided walks."
      />
      <div className={css.bar}>
        <Link className={css.pill} href="/" aria-label="Return to Akhil Vanga’s portfolio">
          <ArrowLeft size={18} />
          Akhil Vanga
        </Link>
        {!busy && !welcome && (
          <div className={css.tools}>
            {onFoot && (
              <>
                <button className={css.pill + " " + css.quick} onClick={() => open("cottage")}>
                  My work
                </button>
                <button className={css.pill} onClick={() => open("map")} aria-label="Island trails">
                  <MapIcon />
                  <span className={css.trailLabel}>Trails</span>
                </button>
                <button
                  className={css.pill}
                  aria-label="Cottage"
                  title="Cottage"
                  onClick={() => open("home")}
                >
                  <House />
                </button>
              </>
            )}
            <button
              className={css.pill}
              aria-label={music ? "Mute island music" : "Play island music"}
              aria-pressed={music}
              onClick={() =>
                void setMusic(!music).catch(() =>
                  setMessage("Sound couldn’t start. Check your browser’s audio settings."),
                )
              }
            >
              {music ? <Volume2 /> : <VolumeX />}
            </button>
            <button className={css.pill} onClick={() => open("help")} aria-label="How to explore">
              <CircleHelp />
            </button>
          </div>
        )}
      </div>
      {busy || welcome ? (
        <div className={css.loading}>
          <h1 role="status">{status === "error" ? "The island couldn’t load" : "Drift"}</h1>
          {status === "loading" && <p>Preparing the island…</p>}
          {status === "ready" && (
            <div className={css.choices}>
              {mode === "arrival" && (
                <button className={css.action} onClick={() => setWelcome(false)}>
                  <Sailboat />
                  Arrive by boat
                </button>
              )}
              <button
                className={css.pill}
                onClick={() => {
                  scene.current?.skip();
                  setWelcome(false);
                }}
              >
                Start on the pier
              </button>
            </div>
          )}
          {status === "error" && (
            <>
              <p>Check your connection and that WebGL is enabled, then try again.</p>
              <button className={css.action} onClick={() => location.reload()}>
                Try again
              </button>
            </>
          )}
        </div>
      ) : (
        <>
          {(onFoot || (mode === "sail" && !transition)) && (
            <button
              className={css.stick}
              aria-label={onFoot ? "Drag to walk" : "Drag to steer"}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                move(e);
              }}
              onPointerMove={move}
              onLostPointerCapture={(e) => {
                e.currentTarget.style.removeProperty("--dx");
                e.currentTarget.style.removeProperty("--dy");
                scene.current?.steer(0, 0);
              }}
            >
              <span />
            </button>
          )}
          <div className={css.bottom}>
            {message ? (
              <p className={css.pill} role="alert">
                {message}
              </p>
            ) : mode === "arrival" ? (
              <button className={css.pill} onClick={() => scene.current?.skip()}>
                Skip arrival
              </button>
            ) : transition ? (
              <p className={css.pill} role="status">
                <Sailboat />
                {transition}…
              </p>
            ) : !onFoot ? (
              <>
                {mode === "sail" ? (
                  <button className={css.pill} onClick={() => sail("cruise")}>
                    <Sailboat /> Auto sail
                  </button>
                ) : (
                  <button className={css.pill} onClick={() => sail("sail")}>
                    <ShipWheel />
                    Take the helm
                  </button>
                )}
                {mode === "return" ? (
                  <button className={css.pill} onClick={() => scene.current?.skip()}>
                    Skip to pier
                  </button>
                ) : (
                  <button className={css.pill} onClick={() => sail("return")}>
                    <Anchor />
                    Return to pier
                  </button>
                )}
              </>
            ) : destination ? (
              <button className={css.pill} onClick={() => scene.current?.cancel()}>
                <Navigation />
                {`Walking to the ${names[destination].toLowerCase()}`}
                <X />
              </button>
            ) : near === "pier" && !portrait ? (
              <>
                {tip && (
                  <div className={css.pill + " " + css.hint}>
                    <span className={css.desktop}>W A S D to walk · Drag to rotate</span>
                    <span className={css.mobile}>Stick to walk · Swipe to look</span>
                  </div>
                )}
                <button className={css.pill} onClick={() => sail("sail")}>
                  <ShipWheel /> Sail
                </button>
                <button
                  className={css.action}
                  onClick={() => sail("cruise")}
                  title="Sail around the island and back to this pier in about a minute"
                >
                  <Sailboat />
                  Auto sail
                </button>
              </>
            ) : near && near !== "pier" ? (
              <button className={css.action} onClick={() => open(near as Panel)}>
                <BookOpen />
                {descriptions[near]}
                <kbd className={css.desktop}>E</kbd>
              </button>
            ) : tip && !portrait ? (
              <div className={css.pill}>
                <span className={css.desktop}>
                  <kbd>W A S D</kbd> Walk
                </span>
                <span className={css.mobile}>Use the stick to walk</span>
                <span>Drag to look</span>
              </div>
            ) : null}
          </div>
          {onFoot && (
            <button
              className={css.pill + " " + css.camera}
              onClick={() => {
                if (portrait) scene.current?.follow();
                else scene.current?.portrait();
                setPortrait(!portrait);
              }}
              aria-label={portrait ? "Return to walking view" : "View traveler"}
              title={portrait ? "Return to walking view" : "View traveler"}
            >
              {portrait ? <Footprints /> : <ScanFace />}
            </button>
          )}
        </>
      )}
      {panel === "scope" && (
        <Telescope
          backLabel="Back to cottage"
          active
          timeline={timeline}
          found={found}
          onFound={(id) => setFound((old) => (old.includes(id) ? old : [...old, id]))}
          onClose={() => setPanel(null)}
          reducedMotion={matchMedia("(prefers-reduced-motion: reduce)").matches}
        />
      )}
      <dialog
        className={css.panel}
        ref={dialog}
        aria-labelledby="coast-heading"
        onCancel={() => setPanel(null)}
        onClick={(e) => {
          if (e.target === dialog.current) setPanel(null);
        }}
      >
        <div className={css.paper}>
          <header>
            <h2 id="coast-heading" tabIndex={-1}>
              {panel ? titles[panel] : ""}
            </h2>
            <button aria-label="Close" onClick={() => setPanel(null)}>
              <X />
            </button>
          </header>
          {panel === "home" && (
            <>
              <p>Visit the cottage to explore my work or look through the telescope.</p>
              <button className={css.action} onClick={()=>walk("cottage")}>Walk to the cottage <Footprints/></button>
              <h3>Island shortcuts</h3>
              <form
                className={css.command}
                onSubmit={(e) => {
                  e.preventDefault();
                  instruct();
                }}
              >
                <input
                  aria-label="Ask the cottage"
                  maxLength={96}
                  value={request}
                  placeholder="Try “lights on” or “telescope”"
                  onChange={(e) => {
                    setReply("");
                    setRequest(e.target.value);
                  }}
                />
                <button className={css.action} disabled={!request.trim()}>
                  Go
                </button>
              </form>
              {reply && <p role="alert">{reply}</p>}
              <h3>Scene</h3>
              <div className={css.options}>
                {(["day", "sunset"] as const).map((m, i) => (
                  <button
                    key={m}
                    aria-pressed={house.mode === m}
                    onClick={() => {
                      configure({ mode: m });
                      setPanel(null);
                    }}
                  >
                    {["Daylight","Sunset"][i]}
                  </button>
                ))}
              </div>
              <h3>Lighting</h3>
              <div className={css.options}>
                {(["auto", "on", "off"] as const).map((l, i) => (
                  <button key={l} aria-pressed={house.lights === l} onClick={() => configure({ lights: l })}>
                    {["Auto", "On", "Off"][i]}
                  </button>
                ))}
              </div>

            </>
          )}
          {panel === "map" && (
            <>
              <TrailMap position={position}/>
              <p>Choose a guided walk. Move at any time to take over.</p>
              <button className={css.action} onClick={() => open("cottage")}>
                See my work here <BookOpen />
              </button>
              {(
                [
                  "cottage",
                  "desk",
                  "books",
                  "scope",
                  "garden",
                  "lighthouse",
                  "pier",
                ] as Place[]
              ).map((p) => (
                <button key={p} className={css.row} onClick={() => walk(p)}>
                  <span>
                    {names[p]}
                    <small>{descriptions[p]}</small>
                  </span>
                  <Footprints />
                </button>
              ))}
            </>
          )}
          {panel === "cottage" && (
            <>
              <div className={css.bio}>
                <div className={css.face} style={{ backgroundImage: `url("${art.portrait}")` }} />
                <p>
                  I’m a product designer with 12+ years of experience. I work on software people use to make
                  decisions under pressure.
                </p>
              </div>
              <p>
                Before I draw a screen, I ask what someone needs to know before they commit. For a pilot, it might
                be when they’ll get home. For an invoice reviewer, it’s whether a charge is justified.
              </p>
              <p>Here’s how that question shaped two of my designs.</p>
            </>
          )}
          {project && (
            <>
              <div
                role="img"
                aria-label={project.subtitle}
                className={css.project}
                style={{
                  backgroundImage: `url("${panel === "desk" ? art.work : art.invoice}")`,
                }}
              />
              <p>
                {project.client} · {project.role}
              </p>
              {panel === "desk" ? (
                <>
                  <p>
                    United pilots could have just minutes to claim a trip. To check the legs of a flight against
                    their schedule, they had to leave the board and find their place again.
                  </p>
                  <p>
                    I led the redesign, tested prototypes with pilots and worked with engineers through rollout. I
                    put the flight legs in expandable rows beside the schedule so pilots could check a trip without
                    losing the list.
                  </p>
                  <p>{project.outcome}</p>
                </>
              ) : (
                <>
                  <p>
                    An invoice reviewer faces a different risk. An AI suggestion can look convincing even when it
                    points to the wrong contract clause.
                  </p>
                  <p>
                    I spent six weeks designing a review flow that puts the disputed charge beside the original
                    clause. The reviewer can compare the evidence and decide whether to accept the match.
                  </p>
                  <p>
                    This is a proposal. I’d test it by giving reviewers a plausible but incorrect match and watching
                    whether they catch it before approval.
                  </p>
                </>
              )}
              <a href={"/work/" + project.slug} target="_blank" rel="noopener noreferrer">
                Read the full case study <ArrowUpRight size={17} />
              </a>
            </>
          )}
          {panel === "approach" && (
            <>
              <p>
                In both projects, the design decision was what to keep in view. The pilot needed their schedule. The
                invoice reviewer needed the source of the charge.
              </p>
              <p>
                I bring product and engineering into that conversation early. We agree on the decision a person
                needs to make, identify what could go wrong, and work through those cases in a prototype.
              </p>
              <p>
                I stay involved through implementation, checking the built product against the same tasks we used in
                design.
              </p>
              <button className={css.action} onClick={() => open("scope")}>
                Explore my skills
              </button>
              <br />
              <Link href="/#contact">
                Get in touch <ArrowUpRight size={17} />
              </Link>
            </>
          )}
          {chapter >= 0 && (
            <div className={css.tour}>
              <p>{chapter + 1} of 4</p>
              {chapter > 0 && (
                <button className={css.back} onClick={() => open(chapters[chapter - 1])}>
                  Back
                </button>
              )}
              {chapter < 3 ? (
                <button className={css.action} onClick={() => open(chapters[chapter + 1])}>
                  {titles[chapters[chapter + 1]]} →
                </button>
              ) : (
                <button className={css.action} onClick={() => setPanel(null)}>
                  Explore the island
                </button>
              )}
            </div>
          )}
          {panel === "lighthouse" && (
            <>
              <div
                className={css.art}
                style={{ backgroundImage: `url("${art.portrait}")` }}
                role="img"
                aria-label="Akhil’s illustrated traveler with yellow jacket and teal backpack"
              />
              <p>
                I built Drift to test a question I often ask at work. Can someone tell where to go without reading
                instructions first?
              </p>
              <p>
                Two paths meet at the beach. Follow the broad one to my cottage and the narrower one to the lighthouse. I added guided walks so you can skip straight to the part of my work you’re curious about.
              </p>
              <button className={css.action} onClick={() => walk("cottage")}>
                Walk to the cottage <Footprints />
              </button>
            </>
          )}
          {panel === "help" && (
            <>
              <p>
                Take the wider path to my cottage. Look for the design desk, the bookshelf and a brass telescope by the window.
              </p>
              <p className={css.desktop}>
                Walk with W A S D or the arrow keys. Hold Shift to run. Drag to rotate and scroll to zoom.
                Press E at a destination or M for the map.
              </p>
              <p className={css.mobile}>
                Drag the stick to walk. Swipe anywhere else to rotate. Tap the prompt when you reach a
                landmark.
              </p>
              <p>
                Choose Auto sail at the pier for a one-minute loop past the dolphins and the kraken. You’ll dock back
                at the pier. Take the helm anytime. Push forward to sail, pull back to reverse and steer left or
                right.
              </p>
              <p>
                The roof lifts away when you step inside. Use the
                face icon to turn the camera around, then the footprints to return.
              </p>
              {onFoot && (
                <button className={css.action} onClick={() => open("map")}>
                  <MapIcon />
                  Choose a trail
                </button>
              )}
            </>
          )}
        </div>
      </dialog>
    </div>
  );
}
