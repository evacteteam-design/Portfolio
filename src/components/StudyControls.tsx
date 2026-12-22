"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowLeft, ChevronDown, CircleAlert, Expand, ExternalLink, Minus, Plus, X } from "lucide-react";
import type { CaseStudy, Decision, StudyScreen } from "@/content/caseStudies";
import { caseStudyImageSize } from "@/lib/case-study-images";
import styles from "./case-study.module.css";

type Sections = readonly (readonly [string, string])[];

export function StudyNav({ sections }: { sections: Sections }) {
  const progress = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState("");
  const contents = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const targets = sections.map(([id]) => document.getElementById(id));
    const update = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const ratio = Math.max(0, Math.min(1, scrollY / max));
      if (progress.current) progress.current.style.transform = `scaleX(${ratio})`;
      const current = targets.filter(node => node && node.getBoundingClientRect().top <= innerHeight * .32).at(-1);
      setActive((ratio >= .999 ? targets.at(-1) : current)?.id ?? "");
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [sections]);

  const links = sections.map(([id, label]) => (
    <a href={`#${id}`} key={id} aria-current={active === id ? "location" : undefined}
      onClick={() => { if (contents.current) contents.current.open = false; }}>
      {label}
    </a>
  ));
  return (
    <nav className={styles.nav} aria-label="Case study">
      <div className={styles.wrap}>
        <Link href="/#work" aria-label="Akhil Vanga, all work"><ArrowLeft aria-hidden="true" /> Akhil Vanga</Link>
        <div className={styles.links}>{links}</div>
        <details ref={contents}
          onBlur={e => {
            if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false;
          }}
          onKeyDown={e => {
            if (e.key === "Escape") {
              e.currentTarget.open = false;
              e.currentTarget.querySelector("summary")?.focus();
            }
          }}>
          <summary>Contents <ChevronDown aria-hidden="true" /></summary>
          <div>{links}</div>
        </details>
      </div>
      <div className={styles.progress} aria-hidden="true" ref={progress} />
    </nav>
  );
}

type FigureProps = Omit<StudyScreen, "caption"> & {
  caption?: string;
  priority?: boolean;
  rowExample?: Decision["rowExample"];
};

const sizes = "(max-width: 850px) 100vw, (max-width: 1500px) 70vw, 1050px";

function detailStyle(size: { width: number; height: number }, [left, top, width]: NonNullable<StudyScreen["detail"]>) {
  return {
    width: `${100 * size.width / width}%`,
    transform: `translate(-${100 * left / size.width}%, -${100 * top / size.height}%)`,
  };
}

export function StudyFigure({ rowExample, priority, ...screen }: FigureProps) {
  const [expanded, setExpanded] = useState(false);
  const screenId = useId();
  const base = rowExample?.collapsed ?? screen;
  const { image, alt, caption, zoomAt } = expanded ? screen : base;
  const { detail } = screen;
  const dialog = useRef<HTMLDialogElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef({ x: 0, y: 0, left: 0, top: 0, moved: false });
  const [zoomed, setZoomed] = useState(false);
  const [opened, setOpened] = useState(false);
  const size = caseStudyImageSize(image);
  const preview = {
    ...size,
    quality: 90,
    sizes,
    unoptimized: !!detail,
    style: detail ? detailStyle(size, detail) : undefined,
  };

  const [focusX, focusY] = zoomAt ?? (detail
    ? [detail[0] + detail[2] / 2, detail[1] + detail[3] / 2]
    : [size.width / 2, size.height / 2]);
  const zoom = (x = focusX / size.width, y = focusY / size.height) => {
    setZoomed(!zoomed);
    if (!zoomed) requestAnimationFrame(() => {
      const el = viewport.current;
      if (!el) return;
      el.scrollLeft = x * el.scrollWidth - el.clientWidth / 2;
      el.scrollTop = y * el.scrollHeight - el.clientHeight / 2;
      el.focus({ preventScroll: true });
    });
  };

  return (
    <figure className={styles.figure}>
      <span id={screenId} className={styles.screen} data-detail={detail ? "" : undefined} style={{
        aspectRatio: detail ? detail[2] / detail[3] : size.width / size.height,
      }}>
        <Image src={base.image} alt={expanded ? "" : base.alt} priority={priority} {...preview} />
        {rowExample && (
          <span className={styles.expansion} data-expanded={expanded}>
            <Image src={screen.image} alt={expanded ? screen.alt : ""} {...preview} />
          </span>
        )}
      </span>
      {screen.sourceCheck && (
        <span className={styles.sourceCheck} aria-hidden="true">
          {([screen.sourceCheck.field, screen.sourceCheck.document]).map((crop, i) => (
            <span key={i}>
              {i === 0 ? "In Axiom CI" : "In the PDF"}
              <span className={styles.screen} data-detail="" style={{ aspectRatio: crop[2] / crop[3] }}>
                <Image src={image} alt="" {...size} unoptimized style={detailStyle(size, crop)} />
              </span>
            </span>
          ))}
        </span>
      )}
      {rowExample && (
        <button type="button" className={styles.rowToggle} aria-controls={screenId} aria-expanded={expanded}
          onClick={() => setExpanded(value => !value)}>
          {expanded ? <Minus aria-hidden="true" /> : <Plus aria-hidden="true" />}
          {`${expanded ? "Close" : "Open"} ${rowExample.label}`}
        </button>
      )}
      <button type="button" className={styles.enlarge} aria-haspopup="dialog"
        aria-label={`${detail ? "Full image" : "Enlarge image"}. ${alt}`}
        onClick={() => { setOpened(true); dialog.current?.showModal(); }}>
        <Expand aria-hidden="true" /> {detail ? "Full image" : "Enlarge"}
      </button>
      <dialog ref={dialog} aria-label={alt} className={styles.viewer} data-lenis-prevent=""
        onClose={() => { setZoomed(false); setOpened(false); }}>
        <div className={styles.tools}>
          <button type="button" onClick={() => dialog.current?.close()}><X /> Close</button>
          {zoomed && <span className={styles.panHint}>Drag or use the arrow keys to pan</span>}
          <button type="button" onClick={() => zoom()}>{zoomed ? <><Minus /> Fit</> : <><Plus /> Zoom</>}</button>
          <a href={image} target="_blank" rel="noreferrer" aria-label="Open original image in a new tab">Original <ExternalLink /></a>
        </div>
        <div className={styles.viewport} ref={viewport} data-zoomed={zoomed} tabIndex={0}
          role="region" aria-label="Screenshot. Use arrow keys to scroll when zoomed.">
          {opened && (
            <button type="button" aria-label={zoomed ? "Fit to window" : "Zoom into screenshot"}
              onPointerDown={event => {
                const el = viewport.current;
                drag.current.moved = false;
                // Native touch scrolling handles swipes and inertia.
                if (!zoomed || !el || event.pointerType !== "mouse" || event.button !== 0) return;
                drag.current = { x: event.clientX, y: event.clientY, left: el.scrollLeft, top: el.scrollTop, moved: false };
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={event => {
                const el = viewport.current;
                if (!el || !zoomed || event.pointerType !== "mouse" || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
                const start = drag.current;
                const dx = event.clientX - start.x, dy = event.clientY - start.y;
                if (!start.moved && Math.hypot(dx, dy) < 4) return;
                start.moved = true;
                el.scrollLeft = start.left - dx;
                el.scrollTop = start.top - dy;
              }}
              onClick={event => {
                if (event.detail && drag.current.moved) return;
                const rect = event.currentTarget.getBoundingClientRect();
                if (event.detail === 0) zoom();
                else zoom((event.clientX - rect.x) / rect.width, (event.clientY - rect.y) / rect.height);
              }}>
              <Image src={image} {...size} unoptimized alt={alt} loading="eager" draggable={false} />
            </button>
          )}
        </div>
        <p>{caption ?? alt}</p>
      </dialog>
      {caption && <figcaption aria-live={rowExample ? "polite" : undefined}>{caption}</figcaption>}
    </figure>
  );
}

const cad = new Intl.NumberFormat("en-US", { currency: "CAD", style: "currency" });
function describeDifference(billed: number, expected: number | null) {
  if (expected === null) return "Unknown";
  const difference = billed - expected;
  if (!difference) return "Matches";
  return `${cad.format(Math.abs(difference) / 100)} ${difference > 0 ? "above" : "below"}`;
}

export function InvoiceExample({ lines }: { lines: NonNullable<CaseStudy["invoiceLines"]> }) {
  const [index, setIndex] = useState(0);
  const resultId = useId();
  return (
    <div className={styles.invoice}>
      <h3>Check a sample charge</h3>
      <div className={styles.switcher} role="group" aria-label="Choose a sample invoice line">
        {lines.map(({ label }, i) => (
          <button key={label} type="button" aria-pressed={index === i} aria-controls={resultId} onClick={() => setIndex(i)}>
            {label}
          </button>
        ))}
      </div>
      <div id={resultId} className={styles.exampleStates} aria-live="polite" aria-atomic="true">
        {lines.map(({ label, billedCents, expectedCents, explanation }, i) => (
          <div key={label} className={index === i ? styles.selected : undefined} aria-hidden={index !== i}>
            <dl>
              <div><dt>Invoiced</dt><dd>{cad.format(billedCents / 100)}</dd></div>
              <div><dt>Expected</dt><dd>{expectedCents === null ? "Rate missing" : cad.format(expectedCents / 100)}</dd></div>
              <div><dt>Difference</dt><dd>{describeDifference(billedCents, expectedCents)}</dd></div>
            </dl>
            <p>{explanation}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MatchExample({ screen, proposal }: {
  screen: StudyScreen;
  proposal: NonNullable<Decision["matchPreview"]>;
}) {
  const [proposed, setProposed] = useState(false);
  const viewId = useId();
  return (
    <div className={styles.match}>
      <div className={styles.switcher} role="group" aria-label="Compare rate warnings">
        <button type="button" aria-pressed={!proposed} aria-controls={viewId} onClick={() => setProposed(false)}>
          In production
        </button>
        <button type="button" aria-pressed={proposed} aria-controls={viewId} onClick={() => setProposed(true)}>
          Proposed change
        </button>
      </div>
      <div id={viewId} className={styles.exampleStates} aria-live="polite" aria-atomic="true">
        <div aria-hidden={proposed}>
          <StudyFigure image={screen.image} alt={screen.alt} caption={screen.caption} detail={screen.detail} zoomAt={screen.zoomAt} />
        </div>
        <div aria-hidden={!proposed} className={proposed ? styles.selected : undefined}>
          <figure className={styles.proposal}>
            <div className={styles.warning}>
              <CircleAlert aria-hidden="true" />
              <div>
                <strong>Contract rate missing</strong>
                <p>Check the agreed rate before comparing prices.</p>
              </div>
            </div>
            <dl>
              <div><dt>Suggested item</dt><dd>{proposal.item}</dd></div>
              <div><dt>Item match confidence</dt><dd>{proposal.confidence}</dd></div>
            </dl>
            <figcaption>{proposal.caption}</figcaption>
          </figure>
        </div>
      </div>
    </div>
  );
}

export function StudyGallery({ pairs, screens }: { pairs?: CaseStudy["beforeAfter"]; screens?: CaseStudy["tabs"] }) {
  const [index, setIndex] = useState(0);
  const pair = pairs?.[index];
  return (
    <>
      <div className={styles.switcher} role="group" aria-label="Choose a screen">
        {(pairs ?? screens)?.map((item, i) => (
          <button type="button" key={item.label} aria-pressed={index === i} onClick={() => setIndex(i)}>
            {item.label}
          </button>
        ))}
      </div>
      <div aria-live="polite" aria-atomic="true">
        {pair && (
          <div className={styles.selected} key={index}>
            <p>{pair.desc}</p>
            <div className={styles.compare}>
              <div>
                <h3>Before</h3>
                <StudyFigure image={pair.beforeImage} alt={pair.beforeAlt} caption={pair.beforeCaption} detail={pair.beforeDetail} />
              </div>
              <div>
                <h3>After</h3>
                <StudyFigure image={pair.afterImage} alt={pair.afterAlt} caption={pair.afterCaption} detail={pair.afterDetail} />
              </div>
            </div>
          </div>
        )}
        {screens && (
          <div className={styles.exampleStates}>
            {screens.map(({ label, ...screen }, i) => (
              <div key={label} aria-hidden={index !== i} inert={index !== i} className={index === i ? styles.selected : undefined}>
                <StudyFigure {...screen} />
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
