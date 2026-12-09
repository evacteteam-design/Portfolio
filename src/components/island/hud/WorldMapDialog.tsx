"use client";

import { Check, MapPin } from "lucide-react";
import { useState } from "react";
import type { HotspotId } from "@/lib/island/house/house-layout";
import { COTTAGE_VIEW, ISLAND_VIEW, PLACES, mapFraction, type MapView, type Place } from "@/lib/island/game/world-places";
import { Dialog } from "./Dialog";
import { CottageBackdrop, IslandBackdrop, PLAYER_ARROW, viewBox } from "./MapGraphics";
import type { PlayerView } from "./Minimap";
import styles from "./world-hud.module.css";

function PinButton({ place, view, found, onTravel }: { place: Place; view: MapView; found: boolean; onTravel: (place: Place) => void }) {
  const { left, top } = mapFraction(view, place.x, place.z);
  const className = `${styles.mapPin} ${found ? styles.mapPinFound : ""} ${place.hotspot ? "" : styles.mapPinPlace}`;
  const position = { left: `${left * 100}%`, top: `${top * 100}%` };
  const mark = found ? <Check aria-hidden="true" /> : <span />;
  return <><button type="button" aria-label={`Travel to ${place.label}${found ? ", discovered" : ""}`}
    className={className} style={position} onClick={() => onTravel(place)}>
    {mark}
    <em>{place.label}</em>
  </button><span aria-hidden="true" className={`${className} ${styles.staticPin}`} style={position}>{mark}</span></>;
}

function YouAreHere({ view, here, show }: { view: MapView; here: PlayerView; show: boolean }) {
  if (!show) return null;
  const { left, top } = mapFraction(view, here.x, here.z);
  return <span className={styles.youAreHere} style={{ left: `${left * 100}%`, top: `${top * 100}%`, transform: `translate(-50%, -50%) rotate(${here.yaw}rad)` }} aria-hidden="true">
    <svg viewBox="-1 -1 2 2"><path d={PLAYER_ARROW} /></svg>
  </span>;
}

/** The big map: an island overview, the cottage floor plan and a checklist. Choosing any place travels there. */
export function WorldMapDialog({ here, indoors, discovered, onTravel, onClose }: {
  /** Where the traveller was when the map opened. */
  here: PlayerView;
  indoors: boolean;
  discovered: readonly HotspotId[];
  onTravel: (place: Place) => void;
  onClose: () => void;
}) {
  const [zone, setZone] = useState<Place["zone"]>(indoors ? "inside" : "outside");
  const cottage = zone === "inside";
  const view = cottage ? COTTAGE_VIEW : ISLAND_VIEW;
  const places = PLACES.filter((place) => place.zone === zone);
  const found = (place: Place) => place.hotspot !== undefined && discovered.includes(place.hotspot);
  return <Dialog label="MAP" title="Where to?" titleId="world-map-title" onClose={onClose} width="min(940px, 100%)" maxHeight="min(92dvh, 860px)">
    <p className={styles.dialogIntro}>You are {indoors ? "inside the cottage" : "outside on the island"}. Choose a stop to travel there.</p>
    <div className={`${styles.segmented} ${styles.mapZones}`} role="radiogroup" aria-label="Map area">
      {(["outside", "inside"] as const).map(area => <label key={area}>
        <input type="radio" name="map-area" checked={area === zone} onChange={() => setZone(area)} />
        <span>{area === "outside" ? "Island" : "Cottage"}</span>
      </label>)}
    </div>
    <div className={styles.mapLayout}>
        <section aria-labelledby="place-list-title">
          <h3 id="place-list-title" className={styles.listHeading}>
            {cottage ? "Cottage stops" : "Island stops"} <span>{places.filter(found).length} of {places.filter(place => place.hotspot).length} discovered</span>
          </h3>
          <ul className={styles.placeList}>
            {places.map((place) => <li key={place.id}>
              <button type="button" onClick={() => onTravel(place)}>
                {found(place) ? <Check aria-hidden="true" className={styles.tick} /> : <MapPin aria-hidden="true" />}
                <span>
                  <strong>{place.label}</strong>
                  <small>{place.detail}{found(place) ? " · discovered" : place.hotspot ? " · not yet found" : ""}</small>
                </span>
              </button>
            </li>)}
          </ul>
        </section>
      <figure className={styles.mapFigure}>
        <figcaption className={styles.pill}>{cottage ? "COTTAGE FLOOR PLAN" : "ISLAND MAP"}</figcaption>
        <div className={styles.mapCanvas} style={{ aspectRatio: `${view.maxX - view.minX} / ${view.maxZ - view.minZ}` }}>
          <svg viewBox={viewBox(view)} aria-hidden="true">{cottage ? <CottageBackdrop /> : <IslandBackdrop />}</svg>
          {places.map(place => <PinButton key={place.id} place={place} view={view} found={found(place)} onTravel={onTravel} />)}
          <YouAreHere view={view} here={here} show={indoors === cottage} />
        </div>
      </figure>
    </div>
  </Dialog>;
}
