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
import { projects } from "@/content/projects";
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
          <p className="text-[length:var(--type-size-body-md)] font-semibold text-[var(--accent-light)] 2xl:text-[clamp(1rem,0.9vw,1.375rem)]">{group.name}</p>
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
    title: "Research and testing",
    summary: "I watch how people do the job and ask what makes them hesitate.",
    href: "/work/ccs-trade-center#research",
    linkLabel: "Read what pilots told me",
    items: [
      "In sessions with United pilots, I noticed people pause before opening a trip. They were unsure whether a click would change their schedule.",
      "I separated viewing a trip from requesting it. Pilots could check the details and close the row without losing their place.",
    ],
  },
  {
    title: "Designing with AI",
    summary: "I show what the system knows and where someone needs to make a call.",
    href: "/work/axiom-ci#decisions",
    linkLabel: "See the invoice review design",
    items: [
      "In Axiom CI, a suggested match can have a confidence score of 100% even when the contract is missing a price.",
      "I put the missing rate beside the suggested match. Reviewers can see what they still need to check before approving a charge.",
    ],
  },
  {
    title: "Product ownership",
    summary: "I decide what belongs in a first version and build enough to test it.",
    href: "#product-ownership",
    linkLabel: "See how I built UX Architect",
    items: [
      "For UX Architect, I started with a question. How much can a designer learn from a rough idea before talking to users?",
      "I included a sample brief so people can judge the output before sharing an idea or using a generation request.",
    ],
  },
  {
    title: "Design systems",
    summary: "I build components in React and TypeScript so I can check how they behave.",
    href: "/design-system",
    linkLabel: "Explore the design system",
    items: [
      "For a dialog, I check where keyboard focus goes when it opens, how you move through it, and where you land when it closes.",
      "The catalog puts a working example beside the code so a developer can try the interaction before using it.",
    ],
  },
];

function CapabilityRow({ capability }: { capability: (typeof capabilities)[number] }) {
  return (
    <details className="capability-row group border-b border-[var(--border)]">
      <summary
        className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_1.5rem] items-start gap-x-3 py-6 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:gap-x-5 sm:py-7 [&::-webkit-details-marker]:hidden"
      >
        <span className="min-w-0">
          <span className="block text-[length:var(--type-size-22)] font-semibold leading-snug tracking-[-0.02em] text-[var(--black)] transition-colors group-hover:text-[var(--accent)]">{capability.title}</span>
          <span className="mt-1.5 block max-w-2xl text-[length:var(--type-size-body-sm)] leading-[1.65] text-[var(--ink2)]">{capability.summary}</span>
        </span>
        <Plus aria-hidden="true" className="mt-1 size-5 text-[var(--accent)] transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none" />
      </summary>
      <div className="flex flex-1 flex-col pb-7 pr-9 sm:pr-11">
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
  { key: "id", header: "ID", compact: true, align: "center" },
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
    let lastDraw = 0;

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

    const drawCanvas = (now: number) => {
      // Advance at the same apparent speed on standard and high refresh displays.
      const frames = lastDraw ? Math.min(3, (now - lastDraw) * .06) : 1;
      lastDraw = now;
      rafRef.current = 0;
      const canvas = canvasRef.current;
      if (canvas) {
        const ratio = Math.min(2, window.devicePixelRatio);
        const width = Math.round(canvas.offsetWidth * ratio);
        const height = Math.round(canvas.offsetHeight * ratio);
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
          ctx.clearRect(0, 0, width / ratio, height / ratio);
          particlesRef.current = particlesRef.current.filter(p => p.opacity > 0.01);
          for (const p of particlesRef.current) {
            if (p.type === "drop") {
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(160, 220, 255, ${p.opacity})`;
              ctx.fill();
              p.x += p.vx * frames;
              p.y += p.vy * frames;
              p.vy += 0.04 * frames;
              p.radius = Math.min(p.radius + 0.04 * frames, p.maxRadius);
              p.opacity *= 0.93 ** frames;
            } else {
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
              ctx.strokeStyle = `rgba(160, 220, 255, ${p.opacity})`;
              ctx.lineWidth = 0.8;
              ctx.stroke();
              p.radius += (p.maxRadius - p.radius) * (1 - 0.93 ** frames);
              p.opacity *= 0.91 ** frames;
            }
          }
        }
      }
      if (particlesRef.current.length > 0) {
        rafRef.current = requestAnimationFrame(drawCanvas);
      } else lastDraw = 0;
    };

    const stopTrail = () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      particlesRef.current = [];
      lastDraw = 0;
      const canvas = canvasRef.current;
      canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    };
    const updateParallax = () => {
      scrollFrame = 0;
      const scroll = Math.min(window.scrollY, hero.offsetHeight);
      if (scroll === lastScroll) return;
      lastScroll = scroll;
      background.style.transform = `translate3d(0, ${scroll * .31}px, 0)`;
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
      background.style.transform = "";
    };
  }, [reduceMotion]);

  return (
    <>
      {/* ═══════════════════════════════════════════════════
          HERO: dark introduction
          ═══════════════════════════════════════════════════ */}
      <section
        ref={heroRef}
        className="home-intro relative flex flex-col justify-center items-center pt-24 pb-10 sm:min-h-screen sm:pt-24 sm:pb-32 overflow-hidden"
      >
        {/* Hero background image with parallax */}
        <div
          ref={heroBackgroundRef}
          className="absolute inset-0 motion-safe:will-change-transform"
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
            <div className="flex flex-col">
              <h1 className="portfolio-hero-title mb-6 !text-[clamp(2.5rem,7vw,7.5rem)] !leading-[1.05] text-white md:order-2 md:mb-0 md:mt-10 lg:mt-12 lg:!text-[clamp(2.5rem,5.4vw,6rem)] 2xl:!text-[clamp(6rem,6vw,9rem)]">
                <span className="intro-line">Enterprise UX,</span>{" "}
                <span className="intro-line"><em className="portfolio-hero-accent italic">Powered</em>{" "}by AI.</span>
              </h1>
              <div className="hero-anim-1 flex flex-col items-start gap-1 border-t border-white/25 pt-6 text-white md:order-1 md:items-center md:gap-2 md:border-0 md:pt-0 lg:items-start">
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
            <div className="intro-actions hero-anim-2 mt-6 md:mt-10">
              <div className="grid grid-cols-2 gap-x-5 md:mx-auto md:flex md:flex-wrap md:items-center md:justify-center md:gap-x-6 md:gap-y-3 lg:justify-start">
                <a
                  href="#work"
                  className="flex min-h-12 min-w-0 items-center justify-between gap-2 border-b border-white/25 py-3 text-[length:var(--type-size-body-sm)] font-semibold text-white transition-colors hover:border-white/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:justify-center md:rounded-full md:border-0 md:bg-white md:px-7 md:py-3.5 md:text-[var(--black)] md:hover:text-[var(--accent-dark)] md:focus-visible:text-[var(--accent-dark)] 2xl:text-[clamp(0.875rem,0.8vw,1.125rem)]"
                >
                  View my work
                  <ArrowDown className="size-4 shrink-0 text-current" aria-hidden="true" />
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
            {!reduceMotion && (
              <div className="flex items-center justify-end gap-4 border-b border-white/25 pb-3">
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
          <span className="text-[length:var(--type-size-caption)] text-white/75">Scroll</span>
          <div className="hero-scroll-line w-px h-10 bg-gradient-to-b from-white/25 to-transparent" />
        </div>
      </section>

      <section id="work" tabIndex={-1} aria-labelledby="selected-work" className="home-section-light home-section-work px-4 sm:px-6 md:px-14">
        <div className="mx-auto max-w-[100rem]">
          <Reveal>
            <h2 id="selected-work" className="text-[length:var(--type-size-section)] leading-[1.07] tracking-[-0.025em] text-[var(--black)] mb-8 md:mb-11">
              Selected <em className="italic text-[var(--accent)]">work.</em>
            </h2>
          </Reveal>
          <div className="work-list">
            {projects.map((project, i) => (
              <ProjectCard key={project.slug} project={project} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          HOW I WORK: capabilities
          ═══════════════════════════════════════════════════ */}
      <section aria-labelledby="approach-title" className="home-section-light border-t border-[var(--border)] px-4 py-16 sm:px-6 sm:py-24 md:px-14 md:py-32">
        <div className="mx-auto grid max-w-[var(--max-w)] gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16 2xl:gap-24">
          <Reveal>
            <div className="max-w-3xl">
              <h2 id="approach-title" className="mb-6 text-[length:var(--type-size-section)] leading-[1.07] tracking-[-0.025em] text-[var(--black)]">
                How I <em className="italic text-[var(--accent)]">work.</em>
              </h2>
              <p className="max-w-3xl text-[length:var(--type-size-body-sm)] leading-[1.85] text-[var(--ink2)] sm:text-[length:var(--type-size-body)]">
                I start with a decision someone needs to make. Can I take this trip and still
                get home on time? Is this invoice safe to approve? I use prototypes to find out
                what information people need before they act.
              </p>
            </div>
          </Reveal>

          <Reveal delay={1} className="min-w-0 max-w-5xl">
            <div className="border-t border-[var(--border)]">
              {capabilities.map((capability) => (
                <CapabilityRow key={capability.title} capability={capability} />
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section
        id="product-ownership"
        aria-labelledby="product-ownership-title"
        className="home-section-blue scroll-mt-24 border-t border-[var(--border)] px-4 py-16 sm:px-6 sm:py-24 md:px-14"
      >
        <div className="mx-auto max-w-[var(--max-w)]">
          <Reveal>
            <h2
              id="product-ownership-title"
              className="mb-6 max-w-3xl text-[length:var(--type-size-section)] leading-[1.07] tracking-[-0.025em] text-[var(--black)]"
            >
              How I built <em className="italic text-[var(--accent)]">UX Architect.</em>
            </h2>
            <p className="mb-8 max-w-3xl text-[length:var(--type-size-body-sm)] leading-[1.85] text-[var(--ink2)] sm:text-[length:var(--type-size-body)]">
              UX Architect turns a product idea into a first draft of a UX brief. I decided what
              the brief should cover, designed the interface, and connected it to an AI service.
            </p>
          </Reveal>

          <div className="grid gap-8 lg:grid-cols-3 lg:gap-12">
            {[
              {
                title: "What to show first",
                body: "I put a short answer first. Anyone who wants to go further can explore possible users, a journey map, and three wireframes. The assumptions are there to test with people.",
              },
              {
                title: "How to use the brief",
                body: "You can speak or type an idea, inspect the wireframes, and export the brief as Markdown or JSON. I wanted people to take the draft back to the tools they already use.",
              },
              {
                title: "What happens at the limit",
                body: "I set limits per visitor and a daily cap to keep the AI service affordable. When a request fails, the interface explains what happened. The sample brief still works.",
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
                Next, I want to see which parts of the brief people use when they start a prototype
                and which parts they rewrite. I haven&apos;t measured adoption or business impact yet.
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
                <h2 className="text-[length:var(--type-size-section)] leading-[1.07] tracking-[-0.025em] text-[var(--black)] mb-8">
                  Hi, I&apos;m <em className="italic text-[var(--accent)]">Akhil.</em>
                </h2>
              </Reveal>

              <Reveal delay={1}>
                <p className="max-w-prose text-[length:var(--type-size-body)] text-[var(--ink2)] leading-[1.85] mb-6">
                  I&apos;m a UX and product designer in Sacramento, California. I work on enterprise
                  tools and AI-assisted products, with a focus on making complex tasks easier to
                  understand and leaving important decisions with the people who use them.
                </p>
              </Reveal>

              <Reveal delay={2}>
                <p className="max-w-prose text-[length:var(--type-size-body)] text-[var(--ink2)] leading-[1.85] mb-6">
                  I have more than 12 years of experience across aviation, healthcare, and government.
                  I&apos;ve often been the individual designer responsible for carrying work from early
                  discovery through delivery.
                </p>
              </Reveal>

              <Reveal delay={2}>
                <p className="mb-8 max-w-prose text-[length:var(--type-size-body)] leading-[1.85] text-[var(--ink2)]">
                  I&apos;m looking for a staff product designer, hands-on UX lead, or product owner role.
                </p>
              </Reveal>

              {/* Contact info */}
              <Reveal delay={2}>
                <div className="flex flex-wrap gap-x-6 gap-y-3 border-t border-[var(--border)] pt-4 text-[length:var(--type-size-body-md)] font-medium text-[var(--accent)]">
                  <a href="tel:+13413457337" className="inline-flex min-h-11 items-center hover:underline">
                    +1 (341) 345-7337
                  </a>
                  <a href="mailto:akhil.vang@gmail.com" className="inline-flex min-h-11 items-center hover:underline">
                    akhil.vang@gmail.com
                  </a>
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
                      className="home-portrait object-cover object-[50%_25%]"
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
              <h2 className="mb-6 text-[length:var(--type-size-section)] leading-[1.07] tracking-[-0.025em] text-[var(--black)]">
                A design system <em className="italic text-[var(--accent)]">you can build on.</em>
              </h2>
            </Reveal>

            <Reveal delay={1}>
              <p className="mb-8 max-w-xl text-[length:var(--type-size-body-md)] leading-[1.85] text-[var(--ink2)] sm:text-[length:var(--type-size-body)]">
                I built this portfolio with my own React and TypeScript library. You can try the
                components, from form fields to data tables, and copy the code into your own
                project under the MIT license.
              </p>
            </Reveal>

            <Reveal delay={2}>
              <Link
                href="/design-system"
                className="av-button av-button--primary av-button--lg w-full sm:w-fit"
              >
                Explore the design system
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
            </Reveal>
          </div>

          <Reveal delay={1} direction="scale" className="min-w-0 border-t border-[var(--border)] pt-8 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            <section className="av-root team-preview min-w-0" aria-labelledby="data-table-preview-title">
              <h3 id="data-table-preview-title" className="text-xl font-semibold text-[var(--ink)]">
                Try the data table
              </h3>
              <p className="mb-4 mt-2 text-sm leading-relaxed text-[var(--ink2)]">
                Search by name, role or ID, or select a column heading to sort.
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
                <h2 className="mb-6 max-w-3xl text-[length:var(--type-size-contact)] leading-[1.05] tracking-[-0.02em] text-white">
                  Let&apos;s <em className="italic text-[var(--accent-light)]">talk.</em>
                </h2>
              </Reveal>
              <Reveal delay={1}>
                <p className="max-w-prose text-[length:var(--type-size-body)] leading-relaxed text-white/80">
                  If you&apos;re hiring for a design or product role, I&apos;d love to hear about your team
                  and the problem you&apos;re working on.
                </p>
              </Reveal>
            </div>
            <Reveal delay={1} className="min-w-0 border-t border-white/20 pt-7 lg:border-l lg:border-t-0 lg:py-2 lg:pl-10">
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
