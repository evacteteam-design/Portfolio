"use client";

import { useEffect, useLayoutEffect, useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Code2, Copy, Plus, Workflow } from "lucide-react";
import { DataTable, type DataTableColumn } from "@akhil-vanga/design-system";
import { Reveal } from "@/components/Reveal";
import { ProjectCard } from "@/components/ProjectCard";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { FAQ } from "@/components/FAQ";
import { caseStudies } from "@/content/caseStudies";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { SKILL_GROUPS } from "@/lib/island/skills/skills";

const heroCredits = [
  { name: "Experience", items: ["12+ years in enterprise UX", "United Airlines", "Quest Diagnostics", "Australian government", "Borouge"] },
  { name: "Certification", items: ["Salesforce Certified Platform User Experience Designer"] },
  { name: "Education", items: ["Master's in Computer Science", "Computer Science & Engineering"] },
  ...SKILL_GROUPS.map((group) => ({ name: group.name, items: group.skills.map((skill) => skill.name) })),
];

const creditsDurationSeconds = 150;

function HeroCreditsList() {
  return (
    <div className="space-y-8 pb-8">
      {heroCredits.map((group) => (
        <div key={group.name}>
          <p className="font-detail text-[length:var(--type-size-caption)] font-semibold uppercase tracking-[0.16em] text-[var(--accent-light)] 2xl:text-[clamp(0.75rem,0.65vw,1rem)]">{group.name}</p>
          <ul className="mt-3 space-y-1">
            {group.items.map((item) => (
              <li key={item} className="text-[length:var(--type-size-body)] leading-relaxed text-white 2xl:text-[clamp(1rem,0.9vw,1.375rem)]">{item}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

const capabilities = [
  {
    number: "1",
    title: "AI-First Product Design",
    summary: "Thoughtful AI experiences grounded in evidence, human control, and working prototypes.",
    href: "/ux-architect",
    linkLabel: "Explore UX Architect",
    items: [
      "Build interactive tools such as UX Architect to explore how AI can support structured UX work, from product briefs to wireframe blueprints.",
      "Design AI-assisted workflows around visible evidence, uncertainty, and human control, as explored in Axiom CI.",
      "Connect product design to working React and TypeScript interfaces, using AI as part of a hands-on design and implementation practice.",
      "Keep a suggested match distinct from an accepted decision, with low-confidence and unmatched states visible.",
    ],
  },
  {
    number: "2",
    title: "Design & Product Ownership",
    summary: "From defining the right problem to shaping, building, and supporting the product.",
    href: "#product-ownership",
    linkLabel: "See product ownership",
    items: [
      "Own UX Architect from product definition and interaction design through a working interface and AI-service integration.",
      "Translate a product idea into a focused experience: an answer, audience hypotheses, a journey, and wireframe blueprints.",
      "Document the reasoning behind decisions so the work can be discussed, challenged, and carried forward by others.",
      "Account for operational constraints as well as UX, including AI-generation limits, abuse protection, and clear failure states.",
    ],
  },
  {
    number: "3",
    title: "Reusable Systems & Implementation",
    summary: "Connected design and code that make consistent experiences easier to build.",
    href: "/design-system",
    linkLabel: "Explore the design system",
    items: [
      "Design configurable patterns instead of treating every screen as a separate problem, as shown in the CCS+ trip-customization workflow.",
      "Build reusable React and TypeScript components with shared tokens, documented examples, and working interactions.",
      "Connect design intent to implementation through responsive behavior, component states, and explicit interaction rules.",
      "Make reuse tangible through a public design-system catalog with live examples and copyable code.",
    ],
  },
  {
    number: "4",
    title: "Product Judgment & Evidence",
    summary: "Clear decisions informed by the wider workflow, real constraints, and honest evidence.",
    href: "/work/ccs-trade-center",
    linkLabel: "Explore a case study",
    items: [
      "Connect interface problems to the decisions people need to make, from evaluating a pilot trip to reviewing an invoice exception.",
      "Frame the wider workflow before refining individual screens, including context, business rules, and the consequences of an action.",
      "Make trade-offs explicit: scanning speed versus detail, automation versus human review, and consistency versus flexibility.",
      "Distinguish design intent, qualitative feedback, and measured outcomes rather than presenting them as interchangeable proof.",
    ],
  },
];

function CapabilityRow({
  capability,
  hidden = false,
  open = false,
  onToggle,
}: {
  capability: (typeof capabilities)[number];
  hidden?: boolean;
  open?: boolean;
  onToggle?: () => void;
}) {
  return (
    <details
      hidden={hidden}
      open={open}
      className="group border-b border-[var(--border)] open:flex open:min-h-full open:flex-col"
    >
      <summary
        onClick={onToggle ? (event) => {
          event.preventDefault();
          onToggle();
        } : undefined}
        className="grid cursor-pointer list-none grid-cols-[2rem_minmax(0,1fr)_1.5rem] items-start gap-x-3 py-6 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:grid-cols-[3rem_minmax(0,1fr)_1.5rem] sm:gap-x-5 sm:py-7 [&::-webkit-details-marker]:hidden"
      >
        <span aria-hidden="true" className="font-detail pt-1 text-[length:var(--type-size-caption)] font-semibold tabular-nums text-[var(--accent)]">0{capability.number}</span>
        <span className="min-w-0">
          <span className="block text-[length:var(--type-size-22)] font-semibold leading-snug tracking-[-0.02em] text-[var(--black)] transition-colors group-hover:text-[var(--accent)]">{capability.title}</span>
          <span className="mt-1.5 block max-w-2xl text-[length:var(--type-size-body-sm)] leading-[1.65] text-[var(--ink2)]">{capability.summary}</span>
        </span>
        <Plus aria-hidden="true" className="mt-1 size-5 text-[var(--accent)] transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none" />
      </summary>
      <div className="flex flex-1 flex-col pb-7 pl-11 sm:pl-[4.25rem]">
        <ul className="grid flex-1 content-start gap-3 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-6">
          {capability.items.map((item) => (
            <li key={item} className="max-w-prose text-[length:var(--type-size-body-sm)] leading-[1.7] text-[var(--ink2)]">{item}</li>
          ))}
        </ul>
        <Link
          href={capability.href}
          className="mt-5 inline-flex min-h-11 items-center gap-2 self-start text-[length:var(--type-size-body-sm)] font-semibold text-[var(--accent)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
        >
          {capability.linkLabel}
          {capability.href.startsWith("#")
            ? <ArrowDown className="size-4" aria-hidden="true" />
            : <ArrowUpRight className="size-4" aria-hidden="true" />}
        </Link>
      </div>
    </details>
  );
}

type PreviewMember = { id: number; name: string; role: string };
const previewMembers: PreviewMember[] = [
  { id: 1, name: "Maya Chen", role: "Designer" },
  { id: 2, name: "Jordan Lee", role: "Engineer" },
  { id: 3, name: "Priya Shah", role: "Product manager" },
  { id: 4, name: "Noah Williams", role: "Researcher" },
  { id: 5, name: "Amara Okafor", role: "Engineer" },
];
const previewColumns: DataTableColumn<PreviewMember>[] = [
  { key: "id", header: "ID", compact: true },
  { key: "name", header: "Member" },
  { key: "role", header: "Role" },
];

interface TrailParticle {
  x: number; y: number;
  radius: number; maxRadius: number;
  opacity: number;
  type: "drop" | "ring";
  vx: number; vy: number;
}

export default function HomePage() {
  const [openCapability, setOpenCapability] = useState<string | null>(null);
  const [emailCopyState, setEmailCopyState] = useState<"idle" | "copied" | "error">("idle");
  const [creditsPaused, setCreditsPaused] = useState(false);
  const [creditsListOpen, setCreditsListOpen] = useState(false);
  const [creditsAnimationDelay, setCreditsAnimationDelay] = useState(0);
  const creditsWindowRef = useRef<HTMLDivElement>(null);
  const creditsScrollPositionRef = useRef(0);
  const heroRef = useRef<HTMLElement>(null);
  const heroBackgroundRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<TrailParticle[]>([]);
  const moveCountRef = useRef(0);
  const rafRef = useRef<number>(0);
  const reduceMotion = usePrefersReducedMotion();
  const creditsScrollable = creditsPaused || creditsListOpen || reduceMotion;

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText("akhil.vang@gmail.com");
      setEmailCopyState("copied");
    } catch {
      setEmailCopyState("error");
    }
  };

  useLayoutEffect(() => {
    if (creditsPaused && creditsWindowRef.current) {
      creditsWindowRef.current.scrollTop = creditsScrollPositionRef.current;
    }
  }, [creditsPaused]);

  const toggleCredits = () => {
    const creditsWindow = creditsWindowRef.current;
    if (!creditsWindow) return;

    if (creditsPaused) {
      const listHeight = creditsWindow.firstElementChild?.getBoundingClientRect().height ?? 0;
      setCreditsAnimationDelay(listHeight ? -(creditsWindow.scrollTop / listHeight) * creditsDurationSeconds : 0);
    } else {
      const roll = creditsWindow.querySelector(".hero-credits-roll");
      if (roll) {
        const transform = window.getComputedStyle(roll).transform;
        creditsScrollPositionRef.current = transform === "none" ? 0 : -new DOMMatrixReadOnly(transform).m42;
      }
    }
    setCreditsPaused(!creditsPaused);
  };

  useEffect(() => {
    if (reduceMotion) return;
    const hero = heroRef.current;
    const background = heroBackgroundRef.current;
    if (!hero || !background) return;
    let heroVisible = true;
    let scrollFrame = 0;
    let lastScroll = -1;

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !heroVisible || document.hidden) return;
      const rect = hero.getBoundingClientRect();
      // Only trail while mouse is inside the hero
      if (e.clientY > rect.bottom || e.clientY < rect.top) return;
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Droplet
      particlesRef.current.push({
        x, y,
        radius: 1.5 + Math.random() * 2,
        maxRadius: 3 + Math.random() * 3,
        opacity: 0.45 + Math.random() * 0.2,
        type: "drop",
        vx: (Math.random() - 0.5) * 0.7,
        vy: (Math.random() - 0.5) * 0.7 - 0.4,
      });

      // Ring every 5 moves
      moveCountRef.current++;
      if (moveCountRef.current % 5 === 0) {
        particlesRef.current.push({
          x, y,
          radius: 3,
          maxRadius: 40,
          opacity: 0.28,
          type: "ring",
          vx: 0, vy: 0,
        });
      }

      if (particlesRef.current.length > 150) {
        particlesRef.current = particlesRef.current.slice(-150);
      }
      if (!rafRef.current) rafRef.current = requestAnimationFrame(drawCanvas);
    };

    const drawCanvas = () => {
      rafRef.current = 0;
      const canvas = canvasRef.current;
      if (canvas) {
        if (canvas.width !== canvas.offsetWidth || canvas.height !== canvas.offsetHeight) {
          canvas.width = canvas.offsetWidth;
          canvas.height = canvas.offsetHeight;
        }
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          particlesRef.current = particlesRef.current.filter(p => p.opacity > 0.01);
          for (const p of particlesRef.current) {
            if (p.type === "drop") {
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(160, 220, 255, ${p.opacity})`;
              ctx.fill();
              p.x += p.vx;
              p.y += p.vy;
              p.vy += 0.04; // gravity drip
              p.radius = Math.min(p.radius + 0.04, p.maxRadius);
              p.opacity *= 0.93;
            } else {
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
              ctx.strokeStyle = `rgba(160, 220, 255, ${p.opacity})`;
              ctx.lineWidth = 0.8;
              ctx.stroke();
              p.radius += (p.maxRadius - p.radius) * 0.07;
              p.opacity *= 0.91;
            }
          }
        }
      }
      if (particlesRef.current.length > 0) {
        rafRef.current = requestAnimationFrame(drawCanvas);
      }
    };

    const stopTrail = () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      particlesRef.current = [];
      const canvas = canvasRef.current;
      canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    };
    const updateParallax = () => {
      scrollFrame = 0;
      const scroll = Math.min(window.scrollY, hero.offsetHeight);
      if (scroll === lastScroll) return;
      lastScroll = scroll;
      background.style.transform = `translateY(${scroll * 0.35}px) scale(1.12)`;
    };
    const handleScroll = () => {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(updateParallax);
    };
    const handleVisibility = () => {
      if (document.hidden) stopTrail();
    };
    const observer = new IntersectionObserver(([entry]) => {
      heroVisible = entry.isIntersecting;
      if (!heroVisible) stopTrail();
    });
    observer.observe(hero);
    hero.addEventListener("pointermove", handleMove);
    window.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);
    updateParallax();
    return () => {
      observer.disconnect();
      hero.removeEventListener("pointermove", handleMove);
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("visibilitychange", handleVisibility);
      cancelAnimationFrame(scrollFrame);
      stopTrail();
      background.style.transform = "scale(1.12)";
    };
  }, [reduceMotion]);

  return (
    <>
      {/* ═══════════════════════════════════════════════════
          HERO: dark introduction
          ═══════════════════════════════════════════════════ */}
      <section
        ref={heroRef}
        className="relative flex flex-col justify-center items-center pt-24 pb-10 sm:min-h-screen sm:pt-24 sm:pb-32 overflow-hidden"
      >
        {/* Hero background image with parallax */}
        <div
          ref={heroBackgroundRef}
          className="absolute inset-0 will-change-transform"
          style={{
            transform: "scale(1.12)",
            transition: "transform 0.05s linear",
          }}
        >
          <Image
            src="/images/hero-bg.png"
            alt=""
            fill
            className="hero-image-drift object-cover"
            sizes="100vw"
            preload
            quality={75}
          />
        </div>

        <div className="hero-ambient hero-ambient--one" aria-hidden="true" />
        <div className="hero-ambient hero-ambient--two" aria-hidden="true" />

        {/* Cinematic overlay: dark left where text lives, fades right so landscape shows */}
        <div className="absolute inset-0" style={{ background: `linear-gradient(105deg, rgba(5,8,18,0.88) 0%, rgba(5,8,18,0.72) 38%, rgba(5,8,18,0.30) 62%, rgba(5,8,18,0.10) 100%)` }} />
        {/* Bottom vignette covers the lower part of the background. */}
        <div className="absolute inset-0" style={{ background: `linear-gradient(to top, rgba(5,8,18,0.88) 0%, rgba(5,8,18,0.60) 28%, rgba(5,8,18,0.20) 50%, transparent 65%)` }} />
        <div className="hero-light-source" aria-hidden="true" />
        <div className="hero-light-rays" aria-hidden="true" />

        {/* Mouse-follow glow */}
        {/* Water trail canvas */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ zIndex: 1 }}
        />

        <div className="relative z-10 mx-auto w-full max-w-[var(--max-w)] px-4 sm:px-6 md:px-14">
          <div className="pointer-events-none absolute -inset-y-10 inset-x-0 bg-[radial-gradient(ellipse_at_center,rgba(5,8,18,0.65),transparent_72%)]" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 bg-[radial-gradient(ellipse_at_center,rgba(5,8,18,0.65),transparent_75%)] lg:block" aria-hidden="true" />
          <div className="relative mx-auto grid max-w-7xl gap-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)] lg:items-center lg:gap-16 2xl:max-w-[min(88vw,160rem)] 2xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] 2xl:gap-[clamp(4rem,5vw,9rem)]">
          <div className="text-left md:text-center lg:text-left">
            <div className="hero-anim-1 flex flex-col">
              <h1 className="portfolio-hero-title mb-6 !text-[clamp(2.5rem,7vw,7.5rem)] !leading-[1.05] text-white md:order-2 md:mb-0 md:mt-10 lg:mt-12 lg:!text-[clamp(2.5rem,5.4vw,6rem)] 2xl:!text-[clamp(6rem,6vw,9rem)]">
                Enterprise UX,<br />
                <em className="portfolio-hero-accent italic hero-accent-glow">Powered</em>{" "}
                by AI.
              </h1>
              <div className="flex flex-col items-start gap-1 border-t border-white/25 pt-6 text-white md:order-1 md:items-center md:gap-2 md:border-0 md:pt-0 lg:items-start">
                <p className="text-[length:var(--type-size-22)] font-semibold 2xl:text-[clamp(1.375rem,1.25vw,1.875rem)]">
                  Akhil Vanga
                </p>
                <p className="text-[length:var(--type-size-body-sm)] leading-relaxed text-[var(--accent-light)] md:text-[length:var(--type-size-body-md)] md:text-white/90 2xl:text-[clamp(1rem,0.9vw,1.375rem)]">
                  Senior UX &amp; AI-First Product Designer
                </p>
                <p className="text-[length:var(--type-size-caption)] text-white/75 sm:text-[length:var(--type-size-body-sm)] 2xl:text-[clamp(0.875rem,0.75vw,1.125rem)]">
                  Sacramento, California
                </p>
              </div>
            </div>
            <div className="hero-anim-2 mt-6 md:mt-10">
              <div className="grid grid-cols-2 gap-x-5 md:mx-auto md:flex md:flex-wrap md:items-center md:justify-center md:gap-x-6 md:gap-y-3 lg:justify-start">
                <a
                  href="#work"
                  className="flex min-h-12 min-w-0 items-center justify-between gap-2 border-b border-white/25 py-3 text-[length:var(--type-size-body-sm)] font-semibold text-white transition-colors hover:text-[var(--accent-light)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:justify-center md:rounded-full md:border-0 md:bg-white md:px-7 md:py-3.5 md:text-[var(--black)] md:hover:bg-[var(--color-catalog-highlight)] 2xl:text-[clamp(0.875rem,0.8vw,1.125rem)]"
                >
                  View my work
                  <ArrowDown className="size-4 shrink-0 text-[var(--accent-light)] md:text-current" aria-hidden="true" />
                </a>
                <Link
                  href="/ux-architect"
                  className="flex min-h-12 min-w-0 items-center justify-between gap-1 border-b border-white/25 py-3 text-[length:var(--type-size-body-sm)] font-semibold text-white transition-colors hover:text-[var(--accent-light)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:inline-flex md:justify-center md:gap-2 md:rounded-full md:border md:border-white/30 md:bg-white/10 md:px-7 md:py-3.5 md:backdrop-blur-sm md:transition-all md:duration-300 md:hover:border-white/50 md:hover:bg-white/20 md:hover:text-white 2xl:text-[clamp(0.875rem,0.8vw,1.125rem)]"
                >
                  Try UX Architect
                  <ArrowUpRight className="size-4 shrink-0 text-[var(--accent-light)] md:text-current" aria-hidden="true" />
                </Link>
                <Link
                  href="/design-system"
                  className="flex min-h-12 min-w-0 items-center justify-between gap-2 border-b border-white/25 py-3 text-[length:var(--type-size-body-sm)] font-semibold text-white transition-colors hover:text-[var(--accent-light)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:inline-flex md:justify-center md:border-0 md:font-medium md:text-white/90 2xl:text-[clamp(0.875rem,0.8vw,1.125rem)]"
                >
                  Design System
                  <ArrowUpRight className="size-3.5 shrink-0 text-[var(--accent-light)]" aria-hidden="true" />
                </Link>
                <a
                  href="#contact"
                  className="flex min-h-12 min-w-0 items-center justify-between gap-2 border-b border-white/25 py-3 text-[length:var(--type-size-body-sm)] font-semibold text-white transition-colors hover:text-[var(--accent-light)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:inline-flex md:justify-start md:border-0 md:px-2 md:font-medium md:text-white/85 md:hover:text-white 2xl:text-[clamp(0.875rem,0.8vw,1.125rem)]"
                >
                  Get in touch
                  <ArrowDown className="size-3.5 shrink-0 text-[var(--accent-light)] md:hidden" aria-hidden="true" />
                </a>
              </div>
            </div>
            <dl className="hero-anim-3 mx-auto mt-8 grid max-w-5xl grid-cols-1 divide-y divide-white/15 border-y border-white/15 md:mt-14 md:grid-cols-3 md:gap-8 md:divide-y-0 md:border-b-0 md:border-t-white/25 md:pt-7 lg:mx-0">
              {[
                { value: "12+ years", label: "Experience" },
                { value: "End-to-end", label: "Design ownership" },
                { value: "Design + code", label: "Systems thinking" },
              ].map(({ value, label }) => (
                <div key={label} className="flex min-w-0 items-baseline justify-between gap-4 py-2.5 md:block md:py-0">
                  <dt className="text-[length:var(--type-size-caption)] leading-snug text-white/75 2xl:text-[clamp(0.875rem,0.75vw,1.125rem)]">
                    {label}
                  </dt>
                  <dd className="mt-1 text-[length:var(--type-size-body-sm)] font-semibold leading-snug text-white sm:text-[length:var(--type-size-body)] 2xl:text-[clamp(1rem,0.9vw,1.375rem)]">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <aside className="hero-anim-2 hidden min-w-0 [text-shadow:0_1px_12px_rgba(5,8,18,0.9)] lg:block 2xl:w-full 2xl:max-w-[38rem]" aria-label="Skills and experience">
            <div className="flex items-center justify-between gap-4 border-b border-white/25 pb-4">
              <p className="font-detail text-[length:var(--type-size-caption)] font-semibold uppercase tracking-[0.16em] text-[var(--accent-light)] 2xl:text-[clamp(0.75rem,0.65vw,1rem)]">The practice</p>
              {!reduceMotion && (
                <div className="flex items-center gap-4">
                  {!creditsListOpen && (
                    <button
                      type="button"
                      onClick={toggleCredits}
                      className="min-h-11 text-[length:var(--type-size-caption)] font-semibold text-white underline decoration-white/60 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white 2xl:text-[clamp(0.875rem,0.75vw,1.125rem)]"
                    >
                      {creditsPaused ? "Play credits" : "Pause credits"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setCreditsListOpen((open) => !open)}
                    className="min-h-11 text-[length:var(--type-size-caption)] font-semibold text-white underline decoration-white/60 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white 2xl:text-[clamp(0.875rem,0.75vw,1.125rem)]"
                  >
                    {creditsListOpen ? "Back to credits" : "View all"}
                  </button>
                </div>
              )}
            </div>
            <div
              key={creditsScrollable ? "list" : "credits"}
              ref={creditsWindowRef}
              data-lenis-prevent={creditsScrollable ? "" : undefined}
              className={`hero-credits-window mt-4 h-[min(48vh,28rem)] 2xl:h-[min(48vh,36rem)] ${creditsScrollable ? "overflow-y-auto overscroll-contain" : "overflow-hidden"}`}
              tabIndex={creditsScrollable ? 0 : undefined}
              aria-label={creditsScrollable ? "Scroll through skills and experience" : undefined}
            >
              <div
                className={creditsScrollable ? undefined : "hero-credits-roll"}
                style={creditsScrollable ? undefined : { animationDuration: `${creditsDurationSeconds}s`, animationDelay: `${creditsAnimationDelay}s` }}
              >
                <HeroCreditsList />
                {!creditsScrollable && <div aria-hidden="true"><HeroCreditsList /></div>}
              </div>
            </div>
          </aside>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="hero-anim-3 hero-scroll-indicator absolute bottom-10 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 sm:flex [@media(max-height:800px)]:hidden">
          <span className="text-[length:var(--type-size-caption)] tracking-[0.2em] uppercase text-white/75">Scroll</span>
          <div className="hero-scroll-line w-px h-10 bg-gradient-to-b from-white/25 to-transparent" />
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          HOW I WORK: capabilities
          ═══════════════════════════════════════════════════ */}
      <section aria-labelledby="approach-title" className="home-section-light border-t border-[var(--border)] px-4 py-16 sm:px-6 sm:py-24 md:px-14 md:py-32">
        <div className="mx-auto grid max-w-[var(--max-w)] gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16 2xl:gap-24">
          <Reveal>
            <div className="max-w-3xl">
              <p className="mb-4 text-[length:var(--type-size-caption)] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">How I work</p>
              <h2 id="approach-title" className="mb-6 text-[length:var(--type-size-section)] leading-[1.07] tracking-[-0.025em] text-[var(--black)]">
                A practical approach to <em className="italic text-[var(--accent)]">complex work.</em>
              </h2>
              <p className="max-w-3xl text-[length:var(--type-size-body-sm)] leading-[1.85] text-[var(--ink2)] sm:text-[length:var(--type-size-body)]">
                For more than 12 years, I&apos;ve designed products across aviation, healthcare, and
                government. I work across research, interaction design, and front-end development,
                and I use AI where it helps solve a real product problem.
              </p>
            </div>
          </Reveal>

          <div className="grid min-w-0 max-w-5xl">
            {/* Reserve space for the tallest view without exposing duplicate content. */}
            <div aria-hidden="true" inert className="invisible pointer-events-none grid border-t border-[var(--border)] [grid-area:1/1]">
              <div className="[grid-area:1/1]">
                {capabilities.map((capability) => (
                  <CapabilityRow key={capability.number} capability={capability} />
                ))}
              </div>
              {capabilities.map((capability) => (
                <div key={capability.number} className="[grid-area:1/1]">
                  <CapabilityRow capability={capability} open />
                </div>
              ))}
            </div>
            <div className="border-t border-[var(--border)] [grid-area:1/1]">
              {capabilities.map((capability) => (
                <CapabilityRow
                  key={capability.number}
                  capability={capability}
                  hidden={openCapability !== null && openCapability !== capability.number}
                  open={openCapability === capability.number}
                  onToggle={() => setOpenCapability((current) => current === capability.number ? null : capability.number)}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section
        id="product-ownership"
        aria-labelledby="product-ownership-title"
        className="home-section-blue scroll-mt-24 border-t border-[var(--border)] px-4 py-16 sm:px-6 sm:py-24 md:px-14"
      >
        <div className="mx-auto max-w-[var(--max-w)]">
          <Reveal>
            <p className="mb-4 text-[length:var(--type-size-caption)] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
              Product Ownership in Practice
            </p>
            <h2
              id="product-ownership-title"
              className="mb-6 max-w-3xl text-[length:var(--type-size-section)] leading-[1.07] tracking-[-0.025em] text-[var(--black)]"
            >
              From idea to a working <em className="italic text-[var(--accent)]">AI product.</em>
            </h2>
            <p className="mb-8 max-w-3xl text-[length:var(--type-size-body-sm)] leading-[1.85] text-[var(--ink2)] sm:text-[length:var(--type-size-body)]">
              I designed and built UX Architect, from deciding what it should do to connecting it
              to an AI service. The project includes the interface, the generation flow, and the
              practical limits needed to run it.
            </p>
          </Reveal>

          <div className="grid gap-8 lg:grid-cols-3 lg:gap-12">
            {[
              {
                title: "Product definition",
                body: "I kept the flow focused: start with an idea or problem, get a short answer, then review audience hypotheses, a journey, and wireframe blueprints. The brief is a starting point to test, not a substitute for research.",
              },
              {
                title: "End-to-end delivery",
                body: "I built the input flow, connected the AI service, and added structured results, a sample brief, and Markdown and JSON exports. You can try the product instead of relying on a slide deck.",
              },
              {
                title: "Operational judgment",
                body: "I added per-visitor limits, a daily generation cap, bot checks in production, and clear error messages. You can also explore a sample without generating anything.",
              },
            ].map((item, i) => (
              <Reveal key={item.title} delay={i + 1} className="h-full">
                <div className="h-full border-t border-[var(--border)] pt-5">
                  <h3 className="mb-3 text-[length:var(--type-size-body)] font-semibold text-[var(--accent)]">{item.title}</h3>
                  <p className="text-[length:var(--type-size-body-sm)] leading-[1.85] text-[var(--ink2)]">{item.body}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal>
            <div className="mt-8 flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:justify-between">
              <p className="max-w-2xl text-[length:var(--type-size-body-sm)] leading-[1.85] text-[var(--ink2)]">
                I&apos;m looking for Product Owner, senior design, and hands-on UX lead roles. The
                next step for UX Architect is to test whether people can turn a generated brief
                into useful work. Adoption and business impact have not been measured.
              </p>
              <Link
                href="/ux-architect"
                className="av-button av-button--primary av-button--lg shrink-0"
              >
                Explore the product I built
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          ABOUT ME: experience and background
          ═══════════════════════════════════════════════════ */}
      <section id="about" className="home-section-light relative overflow-hidden border-t border-[var(--border)] px-4 py-16 sm:px-6 sm:py-20 md:px-14 lg:py-24">
        <div className="max-w-[var(--max-w)] mx-auto">
          <div className="grid gap-8 sm:gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center lg:gap-x-12 2xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.8fr)_minmax(17rem,0.7fr)]">
            {/* Introduction */}
            <div className="min-w-0">
              <Reveal>
                <p className="text-[length:var(--type-size-caption)] font-semibold tracking-[0.14em] uppercase text-[var(--accent)] mb-4">
                  About Me
                </p>
              </Reveal>

              <Reveal delay={1}>
                <h2 className="text-[length:var(--type-size-section)] leading-[1.07] tracking-[-0.025em] text-[var(--black)] mb-8">
                  Hi, I&apos;m <em className="italic text-[var(--accent)]">Akhil.</em>
                </h2>
              </Reveal>

              <Reveal delay={2}>
                <p className="max-w-prose text-[length:var(--type-size-body)] text-[var(--ink2)] leading-[1.85] mb-6">
                  I&apos;m a UX and product designer in Sacramento, California. I work on enterprise
                  tools and AI-assisted products, with a focus on making complex tasks easier to
                  understand and leaving important decisions with the people who use them.
                </p>
              </Reveal>

              <Reveal delay={3}>
                <p className="max-w-prose text-[length:var(--type-size-body)] text-[var(--ink2)] leading-[1.85] mb-6">
                  I have more than 12 years of experience across aviation, healthcare, and government.
                  I&apos;ve often been the individual designer responsible for carrying work from early
                  discovery through delivery.
                </p>
              </Reveal>

              <Reveal delay={3}>
                <div className="mb-8 max-w-prose border-l-2 border-[var(--accent)] pl-4">
                  <p className="mb-1 text-[length:var(--type-size-caption)] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
                    What I&apos;m looking for
                  </p>
                  <p className="text-[length:var(--type-size-body-sm)] leading-relaxed text-[var(--ink)]">
                    Staff-level individual contributor, hands-on UX lead, or Product Owner roles.
                  </p>
                </div>
              </Reveal>

              {/* Contact info */}
              <Reveal delay={4}>
                <div className="flex flex-col sm:flex-row gap-6 pt-6 border-t border-[var(--border)]">
                  <div>
                    <p className="text-[length:var(--type-size-caption)] font-semibold tracking-[0.12em] uppercase text-[var(--ink3)] mb-1.5">Phone</p>
                    <a href="tel:+13413457337" className="text-[length:var(--type-size-body-md)] text-[var(--ink)] font-medium hover:text-[var(--accent)] transition-colors">
                      +1 (341) 345-7337
                    </a>
                  </div>
                  <div>
                    <p className="text-[length:var(--type-size-caption)] font-semibold tracking-[0.12em] uppercase text-[var(--ink3)] mb-1.5">Email</p>
                    <a href="mailto:akhil.vang@gmail.com" className="text-[length:var(--type-size-body-md)] text-[var(--ink)] font-medium hover:text-[var(--accent)] transition-colors">
                      akhil.vang@gmail.com
                    </a>
                  </div>
                </div>
              </Reveal>
            </div>

            {/* Portrait photo */}
            <div className="mx-auto w-full max-w-md lg:mx-0 lg:max-w-xl">
              <Reveal delay={3}>
                <div className="mt-4 relative flex max-w-xl items-start justify-center md:justify-start md:-ml-4">
                  {/* Hidden SVG with clip-path definition */}
                  <svg className="absolute w-0 h-0" aria-hidden="true">
                    <defs>
                      <clipPath id="blobClip" clipPathUnits="objectBoundingBox">
                        <path d="M 0.8798 0.4263 Q 0.9039 0.5000 0.9123 0.5871 Q 0.9208 0.6743 0.8785 0.7553 Q 0.8363 0.8363 0.7387 0.8385 Q 0.6411 0.8407 0.5706 0.8762 Q 0.5000 0.9117 0.4133 0.9150 Q 0.3267 0.9184 0.2393 0.8833 Q 0.1518 0.8482 0.1564 0.7443 Q 0.1610 0.6404 0.0830 0.5702 Q 0.0050 0.5000 0.0523 0.4171 Q 0.0997 0.3342 0.1757 0.2929 Q 0.2517 0.2517 0.3031 0.2003 Q 0.3546 0.1489 0.4273 0.1251 Q 0.5000 0.1014 0.5840 0.0979 Q 0.6680 0.0944 0.7397 0.1415 Q 0.8113 0.1887 0.8335 0.2707 Q 0.8558 0.3526 0.8798 0.4263 Z" />
                      </clipPath>
                    </defs>
                  </svg>
                  {/* Blob background (slightly larger, peeks out) */}
                  <div
                    className="absolute inset-[-16px] bg-gradient-to-br from-[var(--accent-light)]/30 via-[var(--color-portrait-blue)]/20 to-[var(--accent-dark)]/25"
                    style={{ clipPath: "url(#blobClip)" }}
                  />
                  {/* Image clipped to same blob shape */}
                  <div
                    className="relative z-10 aspect-square w-full"
                    style={{ clipPath: "url(#blobClip)" }}
                  >
                    <Image
                      src="/images/my-image.jpeg"
                      alt="Akhil Vanga, UX and product designer"
                      fill
                      sizes="(min-width: 1280px) 576px, (min-width: 1024px) 45vw, 100vw"
                      className="object-cover object-[50%_25%]"
                    />
                  </div>
                </div>
              </Reveal>
            </div>

            {/* Experience and capabilities */}
            <Reveal delay={2} className="min-w-0 lg:col-span-2 2xl:col-span-1">
              <ul aria-label="Experience and capabilities" className="grid gap-x-6 divide-y divide-[var(--border)] border-y border-[var(--border)] sm:grid-cols-3 sm:divide-y-0 2xl:grid-cols-1 2xl:divide-y">
                {[
                  { title: "Years of experience", detail: "Complex enterprise UX", Icon: null },
                  { title: "Product ownership", detail: "From concept to delivery", Icon: Workflow },
                  { title: "Design systems", detail: "Reusable foundations, built in code", Icon: Code2 },
                ].map(({ title, detail, Icon }) => (
                  <li key={title} className="flex min-w-0 items-center gap-4 py-4 sm:py-5">
                    <div className="grid size-10 shrink-0 place-items-center text-[var(--accent)]">
                      {Icon ? (
                        <Icon className="size-6" aria-hidden="true" />
                      ) : (
                        <span className="text-[length:var(--type-size-18)] font-semibold leading-none tabular-nums">
                          <AnimatedCounter end={12} suffix="+" />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[length:var(--type-size-body-sm)] font-semibold leading-snug text-[var(--ink)] sm:text-[length:var(--type-size-body-md)]">
                        {title}
                      </p>
                      <p className="mt-1 text-[length:var(--type-size-caption)] leading-relaxed text-[var(--ink2)] sm:text-[length:var(--type-size-body-sm)]">
                        {detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          DESIGN SYSTEM: reusable component library
          ═══════════════════════════════════════════════════ */}
      <section
        id="design-system"
        className="home-section-blue relative overflow-hidden border-t border-[var(--border)] px-4 py-16 sm:px-6 sm:py-24 md:px-14 md:py-28"
      >
        <div className="relative mx-auto grid max-w-[var(--max-w)] grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
          <div className="min-w-0">
            <Reveal>
              <p className="mb-4 flex items-center gap-2 text-[length:var(--type-size-caption)] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                <span className="h-2 w-2 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                Open React component library
              </p>
            </Reveal>

            <Reveal delay={1}>
              <h2 className="mb-6 text-[length:var(--type-size-section)] leading-[1.07] tracking-[-0.025em] text-[var(--black)]">
                A design system <em className="italic text-[var(--accent)]">you can build on.</em>
              </h2>
            </Reveal>

            <Reveal delay={2}>
              <p className="mb-8 max-w-xl text-[length:var(--type-size-body-md)] leading-[1.85] text-[var(--ink2)] sm:text-[length:var(--type-size-body)]">
                This React and TypeScript library includes design tokens, accessible components,
                live examples, and code you can copy. It covers common patterns such as buttons,
                forms, dialogs, navigation, and data tables. I built it to show how shared styles
                and clear component behavior can make a product easier to maintain.
              </p>
            </Reveal>

            <Reveal delay={3}>
              <div className="flex flex-col gap-4">
                <a
                  href="/design-system"
                  className="av-button av-button--primary av-button--lg w-full sm:w-fit"
                >
                  Explore the design system
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </a>
                <div className="flex flex-wrap gap-x-5 gap-y-1" role="group" aria-label="Design system highlights">
                  <span className="text-[length:var(--type-size-caption)] font-medium text-[var(--ink2)]">30 catalog entries</span>
                  <span className="text-[length:var(--type-size-caption)] font-medium text-[var(--ink2)]">React + TypeScript</span>
                  <span className="text-[length:var(--type-size-caption)] font-medium text-[var(--ink2)]">MIT licensed</span>
                </div>
              </div>
            </Reveal>
          </div>

          <Reveal delay={2} direction="scale" className="min-w-0 border-t border-[var(--border)] pt-8 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            <section className="av-root min-w-0" aria-labelledby="data-table-preview-title">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                Interactive example
              </p>
              <h3 id="data-table-preview-title" className="mt-2 text-xl font-semibold text-[var(--ink)]">
                A data table you can try
              </h3>
              <p className="mb-4 mt-2 text-sm leading-relaxed text-[var(--ink2)]">
                Search or sort this sample team. The table below is a working component.
              </p>
              <DataTable
                caption="Sample team members"
                searchPlaceholder="Search names, roles or IDs"
                columns={previewColumns}
                rows={previewMembers}
                columnsToggleable={false}
                pageSizeOptions={[3, 5]}
                initialPageSize={3}
              />
              <Link href="/design-system#data-table" className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--accent)] hover:underline">
                Explore the full table example <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
            </section>
          </Reveal>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          FEATURED PROJECTS
          ═══════════════════════════════════════════════════ */}
      <section id="work" className="home-section-light home-section-work py-16 sm:py-24 md:py-32 px-4 sm:px-6 md:px-14 border-t border-[var(--border)] relative overflow-hidden">
        <div className="max-w-[var(--max-w)] mx-auto">
          <Reveal>
            <p className="text-[length:var(--type-size-caption)] font-semibold tracking-[0.14em] uppercase text-[var(--accent)] mb-4">
              Featured Projects
            </p>
          </Reveal>

          <Reveal delay={1}>
            <h2 className="text-[length:var(--type-size-section)] leading-[1.07] tracking-[-0.025em] text-[var(--black)] mb-5">
              Case studies in{" "}
              <em className="italic text-[var(--accent)]">enterprise UX.</em>
            </h2>
          </Reveal>

          <Reveal delay={2}>
            <p className="text-[length:var(--type-size-body-sm)] sm:text-[length:var(--type-size-body)] text-[var(--ink2)] leading-[1.85] max-w-2xl mb-10 sm:mb-16">
              One project focuses on pilot scheduling. The other explores AI-assisted contract and
              invoice review. Each case study explains my role, the decisions I made, and what the
              available evidence can and cannot tell us.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 gap-y-10 lg:grid-cols-2 lg:grid-rows-[auto_auto_auto] lg:gap-y-0">
            {caseStudies.map((project, i) => (
              <ProjectCard key={project.slug} project={project} index={i} />
            ))}

          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          FAQ
          ═══════════════════════════════════════════════════ */}
      <FAQ />

      {/* ═══════════════════════════════════════════════════
          LET'S WORK TOGETHER: contact
          ═══════════════════════════════════════════════════ */}
      <section
        id="contact"
        className="relative overflow-hidden px-4 py-16 sm:px-6 sm:py-20 md:px-14 md:py-24"
        style={{ background: "var(--gradient-contact)" }}
      >
        {/* Dot grid */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.06]"
          style={{
            backgroundImage: "radial-gradient(rgba(75,163,227,0.4) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />

        {/* Gradient accent */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: "radial-gradient(ellipse 60% 40% at 30% 70%, rgba(75,163,227,0.12) 0%, transparent 60%)",
          }}
        />

        <div className="relative z-10 max-w-[var(--max-w)] mx-auto">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center lg:gap-16 xl:gap-24">
            <div>
              <Reveal>
                <p className="mb-5 flex items-center gap-3 text-[length:var(--type-size-caption)] font-semibold uppercase tracking-[0.14em] text-[var(--accent-light)]">
                  <span className="h-px w-8 bg-[var(--accent-light)]" aria-hidden="true" />
                  Let&apos;s Work Together
                </p>
              </Reveal>
              <Reveal delay={1}>
                <h2 className="mb-6 max-w-3xl text-[length:var(--type-size-contact)] leading-[1.05] tracking-[-0.02em] text-white">
                  Let&apos;s build something{" "}
                  <em className="italic text-[var(--accent-light)]">impactful</em> together.
                </h2>
              </Reveal>
              <Reveal delay={2}>
                <p className="max-w-prose text-[length:var(--type-size-body)] leading-relaxed text-white/80">
                  I&apos;m looking for staff-level design, hands-on UX lead, and Product Owner roles.
                  If you&apos;re working on an enterprise product or an AI experience, I&apos;d be glad to
                  hear what you&apos;re building.
                </p>
              </Reveal>
            </div>
            <Reveal delay={2} className="min-w-0 border-t border-white/20 pt-7 lg:border-l lg:border-t-0 lg:py-2 lg:pl-10">
              <p className="mb-3 text-[length:var(--type-size-caption)] font-semibold uppercase tracking-[0.14em] text-[var(--accent-light)]">
                Get in touch
              </p>
              <a
                href="mailto:akhil.vang@gmail.com"
                className="group inline-flex min-h-11 max-w-full items-center gap-3 text-[length:var(--type-size-22)] font-semibold text-white transition-colors hover:text-[var(--accent-light)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-light)] sm:text-[length:var(--type-size-28)]"
              >
                <span className="break-all">akhil.vang@gmail.com</span>
                <ArrowUpRight className="size-5 shrink-0 text-[var(--accent-light)]" aria-hidden="true" />
              </a>
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
                <button
                  type="button"
                  onClick={copyEmail}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/30 px-5 text-[length:var(--type-size-body-sm)] font-semibold text-white transition-colors hover:border-white/60 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-light)]"
                >
                  <Copy className="size-4" aria-hidden="true" />
                  Copy email
                </button>
                <div className="flex flex-wrap items-center gap-x-6">
                  <a href="tel:+13413457337" className="inline-flex min-h-11 items-center text-[length:var(--type-size-body-sm)] font-semibold text-white/85 underline decoration-white/40 underline-offset-4 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-light)]">
                    +1 (341) 345-7337
                  </a>
                  <a href="https://www.linkedin.com/in/akvanga/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn (opens in a new tab)" className="inline-flex min-h-11 items-center text-[length:var(--type-size-body-sm)] font-semibold text-white/85 underline decoration-white/40 underline-offset-4 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-light)]">
                    LinkedIn
                  </a>
                </div>
              </div>
              <p role="status" className="mt-3 text-[length:var(--type-size-caption)] text-white/85">
                {emailCopyState === "copied" && "Email address copied."}
                {emailCopyState === "error" && "Could not copy. Select the email address above to copy it."}
              </p>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
