"use client";

import { Sailboat, Check, ChevronRight, House, Map, MapPin, Navigation2 } from "lucide-react";
import { useState } from "react";
import type { HotspotId } from "@/lib/island/house/house-layout";
import { CHART } from "@/lib/island/world/channels";
import { HARBOURS, COTTAGE_VIEW, ISLAND_VIEW, PLACES, mapFraction, type MapView, type Place } from "@/lib/island/game/world-places";
import { Dialog } from "./Dialog";
import { SeaChart, CottageBackdrop, IslandBackdrop, PLAYER_ARROW, viewBox } from "./MapGraphics";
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
export function WorldMapDialog({ offshore, here, indoors, discovered, onTravel, onClose }: {
  /** Where the traveller was when the map opened. */
  offshore: boolean;
  here: PlayerView;
  indoors: boolean;
  discovered: readonly HotspotId[];
  onTravel: (place: Place) => void;
  onClose: () => void;
}) {
  const current = offshore ? "sea" : indoors ? "inside" : "outside";
  const [zone, setZone] = useState<Place["zone"]>(current);
  const sea = zone === "sea";
  const cottage = zone === "inside";
  const view = sea ? CHART : cottage ? COTTAGE_VIEW : ISLAND_VIEW;
  const places = sea ? HARBOURS : PLACES.filter((place) => place.zone === zone);
  const found = (place: Place) => place.hotspot !== undefined && discovered.includes(place.hotspot);
  const foundCount = places.filter(found).length;
  const discoveryCount = places.filter((place) => place.hotspot).length;
  return <Dialog title="Island map" titleId="world-map-title" onClose={onClose}
    className={styles.mapDialog} width="min(940px, 100%)" maxHeight="min(92dvh, 860px)">
    <div className={styles.mapToolbar}>
      <div className={styles.mapZones} role="radiogroup" aria-label="Map area">
        {(["sea", "outside", "inside"] as const).map(area => <label key={area}>
          <input type="radio" name="map-area" checked={area === zone} onChange={() => setZone(area)} />
          <span>{area === "sea" ? <Sailboat aria-hidden="true" /> : area === "outside" ? <Map aria-hidden="true" /> : <House aria-hidden="true" />}{area === "sea" ? "Island" : area === "outside" ? "Garden" : "Cottage"}</span>
        </label>)}
      </div>
    </div>
    <div className={styles.mapSummary}>
      <p className={styles.mapInstruction}>{sea ? "Choose a landmark or pier. The dotted line shows the boat tour." : "Choose a place to travel there."}</p>
      <p className={styles.mapLocation}><Navigation2 aria-hidden="true" />You&apos;re {offshore ? "exploring the coast" : indoors ? "inside the cottage" : "on the island"}</p>
    </div>
    <div className={styles.mapLayout}>
      <section className={styles.mapPlaces} aria-labelledby="place-list-title">
        <div className={styles.listHeading}>
          <h3 id="place-list-title">{sea ? "Around the island" : cottage ? "Cottage places" : "Garden and pier"}</h3>
          {!sea && <span>{foundCount} / {discoveryCount} discovered</span>}
        </div>
        <ul className={styles.placeList}>
          {places.map((place) => <li key={place.id}>
            <button type="button" onClick={() => onTravel(place)}>
              <span className={`${styles.placeIcon} ${found(place) ? styles.placeIconFound : ""}`}>
                {found(place) ? <Check aria-hidden="true" /> : <MapPin aria-hidden="true" />}
              </span>
              <span className={styles.placeCopy}>
                <strong>{place.label}</strong>
                <small>{place.detail}</small>
                {place.hotspot && <span className="av-sr-only">{found(place) ? "Discovered" : "Not yet found"}</span>}
              </span>
              {found(place) && <span className={styles.placeFound} aria-hidden="true">Found</span>}
              <ChevronRight className={styles.placeArrow} aria-hidden="true" />
            </button>
          </li>)}
        </ul>
      </section>
      <figure className={styles.mapFigure}>
        <figcaption className={styles.mapCaption}>
          <span>{sea ? "Island and coast" : cottage ? "Cottage floor plan" : "Cottage garden"}</span>
          {zone === current && <span><Navigation2 aria-hidden="true" />Your location</span>}
        </figcaption>
        <div className={styles.mapCanvas} style={{ aspectRatio: `${view.maxX - view.minX} / ${view.maxZ - view.minZ}` }}>
          <svg viewBox={viewBox(view)} aria-hidden="true">{sea ? <SeaChart /> : cottage ? <CottageBackdrop /> : <IslandBackdrop />}</svg>
          {places.map(place => <PinButton key={place.id} place={place} view={view} found={found(place)} onTravel={onTravel} />)}
          <YouAreHere view={view} here={here} show={zone === current} />
        </div>
      </figure>
    </div>
  </Dialog>;
}
