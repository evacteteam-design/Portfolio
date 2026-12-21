import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Flower2,
  House,
  Map as MapIcon,
  Sailboat,
  Telescope,
  TowerControl,
  X,
} from "lucide-react";
import { useEffect, useRef, type PointerEvent } from "react";
import { places, stops, stickVector, type Place, type Walker } from "@/lib/island/arrival/walk";
import type { Shot } from "@/lib/island/arrival/journey";
import css from "./story.module.css";

export function PortfolioLink() {
  return (
    <Link className={css.island} href="/" prefetch={false}>
      <ArrowLeft aria-hidden="true" /> Back to portfolio
    </Link>
  );
}

export type Popup = Place | "places" | null;
export const icons = {
  pier: Sailboat,
  beacon: TowerControl,
  telescope: Telescope,
  home: House,
  garden: Flower2,
};
const captions = {
  beacon: "My background",
  pier: "Set sail",
  home: "Projects and prototypes",
  telescope: "Explore my skills",
  garden: "After hours",
};
type Handlers = { open: (panel: Popup) => void; go: (id: Place) => void; jump: (id: Shot) => void };

export function Stick({ stick }: { stick: (p: Walker["stick"]) => void }) {
  function steer(e: PointerEvent<HTMLElement>) {
    const pad = e.currentTarget;
    if (!pad.hasPointerCapture(e.pointerId)) return;
    const box = pad.getBoundingClientRect();
    const [x, y] = stickVector(e.clientX - box.x - box.width / 2, e.clientY - box.y - box.height / 2);
    pad.style.setProperty("--dx", x * 30 + "px");
    pad.style.setProperty("--dy", y * 30 + "px");
    stick([x, y]);
  }
  return (
    <div
      className={css.stick}
      aria-hidden="true"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        steer(e);
      }}
      onPointerMove={steer}
      onLostPointerCapture={(e) => {
        e.currentTarget.style.removeProperty("--dx");
        e.currentTarget.style.removeProperty("--dy");
        stick([0, 0]);
      }}
    >
      <span />
    </div>
  );
}
export function IslandControls({
  near,
  open,
  stick,
}: {
  near: Place | null;
  open: Handlers["open"];
  stick: (p: Walker["stick"]) => void;
}) {
  return (
    <>
      <Stick stick={stick} />
      <div className={css.walk}>
        <span className={css.tip}>Click to walk · WASD or arrow keys</span>
        {near && (
          <button onClick={() => open(near)}>
            {captions[near]} <ArrowRight size={17} />
          </button>
        )}
        <button onClick={() => open("places")}>
          <MapIcon size={18} /> Places
        </button>
      </div>
    </>
  );
}

export function PlaceDialog({
  panel,
  open,
  go,
  jump,
  embark,
  loading,
  fail,
}: {
  embark: (auto: boolean) => void;
  loading: boolean;
  fail: boolean;
  panel: Exclude<Popup, null | "telescope">;
} & Handlers) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className={css.dialog}
      ref={dialog}
      aria-labelledby="location-title"
      onCancel={(e) => {
        e.preventDefault();
        open(null);
      }}
      onClick={(e) => {
        if (e.target === dialog.current) open(null);
      }}
    >
      <div>
        <div className={css.row}>
          <h2 id="location-title">{panel === "places" ? "Where to?" : places[panel].label}</h2>
          <button aria-label="Close" className={css.close} onClick={() => open(null)}>
            <X />
          </button>
        </div>
        {panel === "places" && (
          <>
            <p>Tap the ground to walk or choose a destination. Visit the pier to go sailing.</p>
            {stops.map((id) => {
              const Icon = icons[id];
              return (
                <button className={css.destination} key={id} onClick={() => go(id)}>
                  <Icon size={23} />
                  <span>
                    {places[id].label}
                    <small>{captions[id]}</small>
                  </span>
                  <ArrowRight size={18} />
                </button>
              );
            })}
          </>
        )}
        {panel === "beacon" && (
          <>
            <p>
              I’m Akhil, a product designer in Sacramento. I’ve spent 12+ years working on tools for pilots,
              healthcare teams and people in government.
            </p>
            <p>
              I like being there for both the first interview and the final build. A prototype is where I test
              an idea. The working product is where I check that it held up.
            </p>
            <Link className={css.primary} href="/#about">
              More about me <ArrowRight size={18} />
            </Link>
          </>
        )}
        {panel === "home" && (
          <>
            <p>Come inside and try the decisions again, or see what I built from a product idea.</p>
            {(
              [
                "United · Comparing trips",
                "Axiom CI · Invoice review",
                "UX Architect · Working demo",
              ] as const
            ).map((label, i) => (
              <button className={css.destination} key={label} onClick={() => jump((i + 1) as Shot)}>
                <BookOpen size={20} />
                <span>{label}</span>
                <ArrowRight size={18} />
              </button>
            ))}
          </>
        )}
        {panel === "garden" && (
          <>
            <p>
              After work, I make little games. Drift started with a question I kept asking about my own
              portfolio. What if you could try the choices I had to make?
            </p>
            <p>
              My first version had a sprawling villa. I pared it down to one cottage and a few paths so you
              could find my work faster.
            </p>
            <button className={css.primary} onClick={() => open(null)}>
              Keep walking <ArrowRight size={18} />
            </button>
          </>
        )}
        {panel === "pier" && (
          <>
            <p>
              Sail with the dolphins and watch the kraken pull a ghost ship under. Auto sail brings you back
              to the pier in about 48 seconds.
            </p>
            <button disabled={loading} className={css.primary} onClick={() => embark(true)}>
              <Sailboat size={21} /> Auto sail
            </button>
            <button disabled={loading} className={css.steer} onClick={() => embark(false)}>
              Sail yourself <ArrowRight size={18} />
            </button>
            {loading && <p role="status">Getting the boat ready…</p>}
            {fail && <p role="alert">The boat couldn’t load. Try again or keep exploring.</p>}
            <button disabled={loading} className={css.read} onClick={() => jump(4)}>
              Sunset & stargazing <ArrowRight size={18} />
            </button>
          </>
        )}
      </div>
    </dialog>
  );
}
