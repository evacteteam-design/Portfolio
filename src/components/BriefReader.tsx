import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Check, Copy, Download, LayoutPanelTop, Route, Users, PanelsTopLeft } from "lucide-react";
import { Avatar } from "@akhil-vanga/design-system";
import { briefFile, toMarkdown } from "@/lib/brief-presentation";
import type {
  JourneyStage, UXArchitectureResponse, UXPlatform, UserPersona, WireframeBlock, WireframeBlockType, WireframeScreen,
} from "@/types/ux-architect";
import styles from "./brief-reader.module.css";

const formatStep = (index: number) => String(index + 1).padStart(2, "0");

function PersonaCard({ persona }: { persona: UserPersona }) {
  const initials = persona.archetype.replace(/^(the|a|an)\s+/i, "") || persona.archetype;
  return (
    <article>
      <div className={styles.person}>
        <span aria-hidden="true"><Avatar name={initials} /></span>
        <h3>{persona.archetype}</h3>
      </div>
      <p>{persona.context}</p>
      <dl>
        <div><dt>Goal</dt><dd>{persona.primaryGoal}</dd></div>
        <div><dt>Frustration</dt><dd>{persona.coreFrustration}</dd></div>
        <div><dt>Behavior</dt><dd>{persona.keyBehavior}</dd></div>
        <div><dt>Tech comfort</dt><dd>{persona.techComfort}</dd></div>
      </dl>
    </article>
  );
}

function JourneyMap({ stages }: { stages: JourneyStage[] }) {
  return (
    <ol className="grid grid-cols-1 @6xl/brief:grid-cols-5 @6xl/brief:gap-x-4">
      {stages.map((stage, index) => {
        const isLast = index === stages.length - 1;

        return (
          <li
            key={`${stage.stageName}-${index}`}
            className="grid min-w-0 grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 @6xl/brief:row-span-5 @6xl/brief:grid-cols-1 @6xl/brief:grid-rows-subgrid"
          >
            <div className="flex flex-col items-center @6xl/brief:flex-row @6xl/brief:pb-3" aria-hidden="true">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--av-color-brand)] text-xs font-bold text-white">
                {formatStep(index)}
              </span>
              {!isLast && (
                <span className="my-1 w-px flex-1 bg-[var(--av-color-border)] @6xl/brief:my-0 @6xl/brief:-mr-2 @6xl/brief:ml-2 @6xl/brief:h-px @6xl/brief:w-auto" />
              )}
            </div>
            {/* Stages share subgrid rows on wide layouts so each detail row lines up across the map. */}
            <div
              className={`grid min-w-0 grid-cols-1 gap-3 pb-5 wrap-anywhere @2xl/brief:grid-cols-3 @2xl/brief:gap-x-5 @6xl/brief:row-span-4 @6xl/brief:mb-0 @6xl/brief:grid-cols-1 @6xl/brief:grid-rows-subgrid ${isLast ? "" : "mb-4"}`}
            >
              <div className="min-w-0 @2xl/brief:col-span-3 @6xl/brief:col-span-1">
                <h3 className="text-lg font-semibold leading-snug text-[var(--av-color-ink)]">
                  {stage.stageName}
                </h3>
                <p className="mt-2 max-w-full text-[.94rem] leading-snug text-[var(--av-color-brand-hover)]">
                  {stage.emotionalState}
                </p>
              </div>
              <JourneyDetail label="Action" value={stage.userAction} />
              <JourneyDetail label="Friction" value={stage.friction} />
              <JourneyDetail label="Opportunity" value={stage.uxOpportunity} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function JourneyDetail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 border-t border-[var(--av-color-border)] pt-3">
      <p className="text-base font-semibold text-[var(--av-color-ink)]">
        {label}
      </p>
      <p className="mt-1 text-[.98rem] leading-relaxed text-[var(--av-color-muted)]">{value}</p>
    </div>
  );
}

// In desktop frames wide enough for two columns, these blocks still span the full row.
const fullWidthBlocks: ReadonlySet<WireframeBlockType> = new Set([
  "header",
  "tabs",
  "hero",
  "search",
  "media",
  "card-grid",
  "cta",
]);

const mapPins = [
  { left: "24%", top: "36%" },
  { left: "55%", top: "64%" },
  { left: "78%", top: "28%" },
];

// Half-width blocks pair up in two-column frames; one left without a partner takes the full row.
function getFullRowFlags(blocks: WireframeBlock[]): boolean[] {
  const isFullWidth = blocks.map((block) => fullWidthBlocks.has(block.type));
  let awaitingPartner = false;
  return isFullWidth.map((full, index) => {
    if (full) {
      awaitingPartner = false;
      return true;
    }
    awaitingPartner = !awaitingPartner;
    const nextIsHalfWidth = index + 1 < blocks.length && !isFullWidth[index + 1];
    return awaitingPartner && !nextIsHalfWidth;
  });
}

function WireframeShape({ type }: { type: WireframeBlockType }) {
  const line = "h-1.5 rounded bg-[var(--av-color-border)]";
  const shortLine = "h-1.5 w-2/3 rounded bg-[var(--av-color-border)]";
  const heading = "h-2.5 rounded bg-[var(--av-color-muted)] opacity-40";
  const placeholder = "rounded-md border border-[var(--av-color-border)] bg-[var(--av-color-surface)]";

  if (type === "tabs") {
    return (
      <div className={`grid grid-cols-4 gap-1 p-1 ${placeholder}`}>
        {[0, 1, 2, 3].map((item) => (
          <span
            key={item}
            className={`grid h-6 place-items-center rounded ${
              item === 0 ? "bg-[var(--av-color-canvas)] shadow-sm" : ""
            }`}
          >
            <span
              className={`h-1.5 w-3/5 rounded ${
                item === 0 ? "bg-[var(--av-color-brand)] opacity-70" : "bg-[var(--av-color-border)]"
              }`}
            />
          </span>
        ))}
      </div>
    );
  }
  if (type === "map") {
    return (
      <div
        className={`relative h-20 overflow-hidden ${placeholder}`}
        style={{
          backgroundImage:
            "linear-gradient(var(--av-color-border) 1px, transparent 1px), linear-gradient(90deg, var(--av-color-border) 1px, transparent 1px)",
          backgroundSize: "1rem 1rem",
        }}
      >
        {mapPins.map((pin, item) => (
          <span
            key={item}
            className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--av-color-canvas)] bg-[var(--av-color-brand)]"
            style={pin}
          />
        ))}
      </div>
    );
  }
  if (type === "media") {
    return (
      <div className={`relative h-20 overflow-hidden ${placeholder}`}>
        <svg
          className="absolute inset-0 h-full w-full text-[var(--av-color-border)]"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 0L100 100M100 0L0 100"
            stroke="currentColor"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span className="absolute inset-x-0 bottom-1.5 flex justify-center gap-1">
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              className={`h-1.5 w-1.5 rounded-full ${
                dot === 0 ? "bg-[var(--av-color-brand)] opacity-70" : "bg-[var(--av-color-border)]"
              }`}
            />
          ))}
        </span>
      </div>
    );
  }
  if (type === "chat") {
    const incoming = "h-4 rounded-lg rounded-bl-sm bg-[var(--av-color-border)] opacity-60";
    return (
      <div className="grid gap-1.5">
        <span className={`w-3/4 ${incoming}`} />
        <span className="h-4 w-3/5 justify-self-end rounded-lg rounded-br-sm bg-[var(--av-color-brand)] opacity-50" />
        <span className={`w-1/2 ${incoming}`} />
        <div className="mt-0.5 flex h-7 items-center gap-2 rounded-full border border-[var(--av-color-border)] px-2.5">
          <span className={`flex-1 ${line}`} />
          <span className="h-3.5 w-3.5 shrink-0 rounded-full bg-[var(--av-color-brand)] opacity-70" />
        </div>
      </div>
    );
  }
  if (type === "calendar") {
    return (
      <div className="grid gap-1.5">
        <div className="flex items-center justify-between gap-3">
          <span className={`w-1/3 ${heading}`} />
          <span className="flex gap-1">
            <span className="h-3 w-3 rounded-full bg-[var(--av-color-border)]" />
            <span className="h-3 w-3 rounded-full bg-[var(--av-color-border)]" />
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: 14 }, (_, day) => (
            <span
              key={day}
              className={`h-4 rounded-sm ${
                day === 9
                  ? "bg-[var(--av-color-brand)] opacity-70"
                  : "bg-[var(--av-color-border)] opacity-50"
              }`}
            />
          ))}
        </div>
      </div>
    );
  }
  if (type === "search") {
    return (
      <div className="flex h-8 items-center gap-2 rounded-md border border-[var(--av-color-border)] bg-[var(--av-color-surface)] px-2">
        <span className="h-3 w-3 shrink-0 rounded-full border-2 border-[var(--av-color-border)]" />
        <span className="h-1.5 w-1/2 rounded bg-[var(--av-color-border)]" />
      </div>
    );
  }
  if (type === "cta") {
    return <div className="h-8 w-full rounded-md bg-[var(--av-color-brand)] opacity-70 @md/frame:w-2/5" />;
  }
  if (type === "card-grid" || type === "metric") {
    // Narrow frames show two items; wider frames reveal the third.
    return (
      <div className="grid grid-cols-2 gap-1.5 @sm/frame:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className={`gap-1.5 rounded-md p-1.5 ${item === 2 ? "hidden @sm/frame:grid" : "grid"} ${
              type === "metric"
                ? "bg-[var(--av-color-surface)]"
                : "border border-[var(--av-color-border)]"
            }`}
          >
            {type === "metric" ? (
              <>
                <span className="h-3 w-1/2 rounded bg-[var(--av-color-brand)] opacity-50" />
                <span className="h-1.5 w-3/4 rounded bg-[var(--av-color-border)]" />
              </>
            ) : (
              <>
                <span className="h-8 rounded bg-[var(--av-color-border)] opacity-60" />
                <span className={line} />
                <span className={shortLine} />
              </>
            )}
          </div>
        ))}
      </div>
    );
  }
  if (type === "list") {
    return (
      <div className="grid gap-1.5">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="flex items-center gap-2 border-b border-[var(--av-color-border)] pb-1.5 last:border-b-0 last:pb-0"
          >
            <span className="h-6 w-6 shrink-0 rounded-full bg-[var(--av-color-border)] opacity-60" />
            <span className="grid flex-1 gap-1">
              <span className={line} />
              <span className={shortLine} />
            </span>
          </div>
        ))}
      </div>
    );
  }
  if (type === "form") {
    return (
      <div className="grid gap-2">
        {[0, 1].map((item) => (
          <div key={item} className="grid gap-1">
            <span className="h-1.5 w-1/3 rounded bg-[var(--av-color-border)]" />
            <span className="h-7 rounded-md border border-[var(--av-color-border)] bg-[var(--av-color-surface)]" />
          </div>
        ))}
      </div>
    );
  }
  if (type === "chart") {
    return (
      <div className="flex h-16 items-end gap-1.5 rounded-md bg-[var(--av-color-surface)] p-2">
        {[35, 70, 50, 90, 60].map((height, item) => (
          <span
            key={item}
            className="flex-1 rounded-t bg-[var(--av-color-brand)] opacity-50"
            style={{ height: `${height}%` }}
          />
        ))}
      </div>
    );
  }
  if (type === "hero") {
    return (
      <div className="grid gap-1.5 rounded-md bg-[var(--av-color-surface)] p-2.5">
        <span className={`w-2/3 ${heading}`} />
        <span className={line} />
        <span className="h-1.5 w-4/5 rounded bg-[var(--av-color-border)]" />
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between gap-3">
      <span className={`w-1/3 ${heading}`} />
      <span className="flex gap-1.5">
        <span className="h-4 w-4 rounded-full bg-[var(--av-color-border)]" />
        <span className="h-4 w-4 rounded-full bg-[var(--av-color-border)]" />
      </span>
    </div>
  );
}

function BlockNumber({ number, compact = false }: { number: number; compact?: boolean }) {
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full bg-[var(--av-color-brand)] font-bold leading-none text-white ${
        compact ? "h-4 w-4 text-[length:var(--type-size-micro)]" : "h-6 w-6 text-[length:var(--type-size-small)]"
      }`}
      aria-hidden="true"
    >
      {number}
    </span>
  );
}

function WireframeBlockPreview({
  block,
  number,
  spanFullRow,
}: {
  block: WireframeBlock;
  number: number;
  spanFullRow: boolean;
}) {
  return (
    <div
      className={`grid min-w-0 content-start gap-1.5 rounded-lg border border-dashed border-[var(--av-color-border)] p-2 ${
        spanFullRow ? "@md/frame:col-span-2" : ""
      }`}
    >
      <div className="flex min-w-0 items-center gap-1.5">
        <BlockNumber number={number} compact />
        <span className="truncate text-[length:var(--type-size-small)] font-semibold text-[var(--av-color-ink)]">
          {block.label}
        </span>
      </div>
      <WireframeShape type={block.type} />
    </div>
  );
}

function DeviceFrame({
  platform,
  label,
  children,
}: {
  platform: UXPlatform;
  label: string;
  children: ReactNode;
}) {
  if (platform === "Mobile app") {
    return (
      <div
        role="img"
        aria-label={label}
        className="mx-auto w-full max-w-[18rem] rounded-[2rem] bg-[var(--av-color-ink)] p-1.5 shadow-[0_18px_40px_rgb(15_35_55/18%)]"
      >
        <div className="@container/frame overflow-hidden rounded-[1.625rem] bg-[var(--av-color-canvas)]">
          <div className="flex items-center justify-between px-5 pb-1 pt-2.5">
            <span className="text-[length:var(--type-size-tiny)] font-semibold text-[var(--av-color-ink)]">9:41</span>
            <span className="h-4 w-16 rounded-full bg-[var(--av-color-ink)]" />
            <span className="h-2 w-5 rounded-sm border border-[var(--av-color-ink)]" />
          </div>
          <div className="grid grid-cols-1 gap-2 p-2.5">{children}</div>
          <div className="flex justify-center pb-2 pt-1">
            <span className="h-1 w-20 rounded-full bg-[var(--av-color-ink)] opacity-70" />
          </div>
        </div>
      </div>
    );
  }

  const isDashboard = platform === "Enterprise dashboard";

  return (
    <div
      role="img"
      aria-label={label}
      className="w-full overflow-hidden rounded-xl border border-[var(--av-color-border)] bg-[var(--av-color-canvas)] shadow-[0_12px_32px_rgb(15_35_55/10%)]"
    >
      <div className="flex items-center gap-2 border-b border-[var(--av-color-border)] bg-[var(--av-color-surface)] px-3 py-2">
        <span className="flex shrink-0 gap-1">
          {[0, 1, 2].map((dot) => (
            <span key={dot} className="h-2 w-2 rounded-full bg-[var(--av-color-border)]" />
          ))}
        </span>
        <span className="h-4 flex-1 rounded-full bg-[var(--av-color-canvas)]" />
      </div>
      <div className={isDashboard ? "grid grid-cols-[2.25rem_minmax(0,1fr)]" : "grid grid-cols-1"}>
        {isDashboard && (
          <div className="grid content-start justify-items-center gap-2 border-r border-[var(--av-color-border)] bg-[var(--av-color-surface)] py-3">
            {[0, 1, 2, 3].map((item) => (
              <span
                key={item}
                className={`h-4 w-4 rounded ${
                  item === 0
                    ? "bg-[var(--av-color-brand)] opacity-70"
                    : "bg-[var(--av-color-border)]"
                }`}
              />
            ))}
          </div>
        )}
        <div className="@container/frame min-w-0 p-3">
          <div className="grid grid-cols-1 gap-2 @md/frame:grid-cols-2">{children}</div>
        </div>
      </div>
    </div>
  );
}

function WireframeCard({
  screen,
  index,
  platform,
}: {
  screen: WireframeScreen;
  index: number;
  platform: UXPlatform;
}) {
  const isMobile = platform === "Mobile app";
  const fullRow = getFullRowFlags(screen.blocks);
  const firstRowStyles = isMobile
    ? "@4xl/brief:border-t-0 @4xl/brief:pt-0"
    : "@6xl/brief:border-t-0 @6xl/brief:pt-0";

  return (
    <div className={`@container/screen h-full pb-5 ${index > 0 ? "border-t border-[var(--av-color-border)] pt-5" : ""} ${index < 3 ? firstRowStyles : ""}`}>
      <div className={styles.screenLayout}>
        <div className="min-w-0">
          <h3 className="text-lg font-semibold leading-snug text-[var(--av-color-ink)]">
            {screen.screenName}
          </h3>
          <p className="mt-1 text-[.98rem] leading-relaxed text-[var(--av-color-muted)]">
            {screen.purpose}
          </p>
        </div>
        <div
          className={`grid grid-cols-1 items-start gap-5 ${
            isMobile
              ? "@lg/screen:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]"
              : "@2xl/screen:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
          }`}
        >
          <DeviceFrame platform={platform} label={`${screen.screenName} wireframe preview`}>
            {screen.blocks.map((block, blockIndex) => (
              <WireframeBlockPreview
                key={`${block.type}-${blockIndex}`}
                block={block}
                number={blockIndex + 1}
                spanFullRow={!isMobile && fullRow[blockIndex]}
              />
            ))}
          </DeviceFrame>
          <ol className="grid gap-3" aria-label={`${screen.screenName} annotations`}>
            {screen.blocks.map((block, blockIndex) => (
              <li
                key={`${block.type}-${blockIndex}`}
                className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-2.5"
              >
                <BlockNumber number={blockIndex + 1} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--av-color-ink)]">{block.label}</p>
                  <p className="mt-1 text-[.98rem] leading-relaxed text-[var(--av-color-muted)]">
                    {block.annotation}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

function WireframeGallery({
  screens,
  platform,
}: {
  screens: WireframeScreen[];
  platform: UXPlatform;
}) {
  // Phones fit three-up sooner than browser frames, which need more width to read as desktop layouts.
  const columns =
    platform === "Mobile app" ? "@4xl/brief:grid-cols-3" : "@6xl/brief:grid-cols-3";

  return (
    <div className={`grid grid-cols-1 gap-8 ${styles.gallery} ${columns}`} data-mobile={platform === "Mobile app"}>
      {screens.map((screen, index) => (
        <WireframeCard
          key={`${screen.screenName}-${index}`}
          screen={screen}
          index={index}
          platform={platform}
        />
      ))}
    </div>
  );
}

function Overview({ data }: { data: UXArchitectureResponse }) {
  return (
    <>
      <div className={styles.overview}>
        <section>
          <h3>Quick answer</h3>
          <p className={styles.answer}>{data.quickAnswer.answer}</p>
        </section>
        <section>
          <h3>Next steps</h3>
          <ol className={styles.steps}>
            {data.quickAnswer.steps.map((step, index) => (
              <li key={step.title}>
                <span aria-hidden="true">{formatStep(index)}</span>
                <div><h4>{step.title}</h4><p>{step.detail}</p></div>
              </li>
            ))}
          </ol>
        </section>
      </div>
      <section className={styles.plan}>
        <h3>What to test first</h3>
        <dl>
          <div><dt>Assumption</dt><dd>{data.validation.assumption}</dd></div>
          <div><dt>How to test it</dt><dd>{data.validation.experiment}</dd></div>
          <div><dt>What would change the design</dt><dd>{data.validation.decision}</dd></div>
        </dl>
      </section>
    </>
  );
}

function ExportToolbar({ data }: { data: UXArchitectureResponse }) {
  const [status, setStatus] = useState<"copied" | "failed" | "downloadFailed" | null>(null);
  useEffect(() => {
    if (status !== "copied") return;
    const timer = window.setTimeout(() => setStatus(null), 2400);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(toMarkdown(data));
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  function download(format: "md" | "json") {
    try {
      const { name, blob } = briefFile(data, format);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
      link.click();
      setStatus(null);
    } catch {
      setStatus("downloadFailed");
    }
  }

  const CopyIcon = status === "copied" ? Check : Copy;
  return (
    <div className={styles.exports} role="group" aria-label="Export the full brief">
      <button type="button" aria-label="Copy Markdown brief" onClick={copy}>
        <CopyIcon aria-hidden="true" /> <span aria-live="polite">{status === "copied" ? "Copied" : "Copy"}</span>
      </button>
      <button type="button" aria-label="Download Markdown (.md)" onClick={() => download("md")}>
        <Download aria-hidden="true" /> <span>Markdown</span><span>.md</span>
      </button>
      <button type="button" aria-label="Download JSON (.json)" onClick={() => download("json")}>
        <Download aria-hidden="true" /> JSON
      </button>
      {status === "failed" && <p role="alert">Clipboard access is blocked. Download the Markdown file instead.</p>}
      {status === "downloadFailed" && <p role="alert">Download unavailable. Use Copy to save the brief as text.</p>}
    </div>
  );
}

const sections = [
  { name: "Overview", Icon: LayoutPanelTop },
  { name: "Personas", Icon: Users },
  { name: "Journey", Icon: Route },
  { name: "Wireframes", Icon: PanelsTopLeft },
];

function BriefSections({ data, platform }: { data: UXArchitectureResponse; platform: UXPlatform }) {
  const [active, setActive] = useState(0);
  const id = useId();
  const strip = useRef<HTMLDivElement>(null);
  const panels = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const primary = data.personas[0];

  useLayoutEffect(() => {
    // If the strip was pinned while reading a long section, start the new one
    // directly under it. When the title is visible, leave the page exactly where it is.
    const bar = strip.current;
    const body = panels.current;
    if (!bar || !body) return;
    const offset = body.getBoundingClientRect().top - bar.getBoundingClientRect().bottom;
    if (offset < -1) window.scrollBy({ top: offset, behavior: "instant" });
  }, [active]);

  return (
    <div className={styles.sections}>
      <div className={styles.tabBar} role="tablist" aria-label="Brief sections" ref={strip}>
        {sections.map(({ name, Icon }, index) => (
          <button
            key={name} ref={node => { buttons.current[index] = node; }}
            id={`${id}-tab-${index}`} type="button" role="tab"
            aria-selected={index === active} aria-controls={`${id}-panel-${index}`}
            tabIndex={index === active ? 0 : -1}
            onClick={() => setActive(index)}
            onKeyDown={event => {
              const count = sections.length;
              const next = {
                ArrowLeft: (index + count - 1) % count,
                ArrowRight: (index + 1) % count,
                Home: 0, End: count - 1,
              }[event.key];
              if (next === undefined) return;
              event.preventDefault();
              buttons.current[next]?.focus({ preventScroll: true });
              setActive(next);
            }}
          >
            <Icon aria-hidden="true" />{name}
          </button>
        ))}
      </div>
      <div className={styles.panels} ref={panels}>
        {sections.map(({ name }, index) => (
          <div key={name} role="tabpanel" id={`${id}-panel-${index}`} aria-labelledby={`${id}-tab-${index}`}
            hidden={active !== index} tabIndex={0} className={styles.panel}>
            {name === "Overview" && <Overview data={data} />}
            {name === "Personas" && (
              <div className={styles.personas}>
                {data.personas.map(persona => <PersonaCard key={persona.archetype} persona={persona} />)}
              </div>
            )}
            {name === "Journey" && (
              <>
                <p className={styles.scenario}><strong>{primary.archetype}</strong> {primary.primaryGoal}</p>
                <JourneyMap stages={data.journey} />
              </>
            )}
            {name === "Wireframes" && <WireframeGallery screens={data.wireframes} platform={platform} />}
          </div>
        ))}
      </div>
    </div>
  );
}

export function BriefReader({ data, platform, sample, onBack }: {
  data: UXArchitectureResponse;
  platform: UXPlatform;
  sample: boolean;
  onBack: () => void;
}) {
  return (
    <article className={styles.reader} aria-labelledby="brief-title">
      <div className={styles.tools}>
        <button className={styles.back} type="button" onClick={onBack}>
          <ArrowLeft aria-hidden="true" /> {sample ? "Close sample" : "Edit idea"}
        </button>
        <ExportToolbar data={data} />
      </div>
      <header className={styles.heading}>
        <h2 id="brief-title" tabIndex={-1}>{data.projectTitle}</h2>
        <p>{data.valueProposition}</p>
        <div className={styles.meta}>
          <strong>{sample ? "Sample · " : ""}{platform}</strong>
          <span>{data.researchNote}</span>
        </div>
      </header>
      <BriefSections data={data} platform={platform} />
    </article>
  );
}
