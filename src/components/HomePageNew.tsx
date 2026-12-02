"use client";

import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Code2, Workflow } from "lucide-react";
import { DataTable, type DataTableColumn } from "@akhil-vanga/design-system";
import { Reveal } from "@/components/Reveal";
import { ProjectCard } from "@/components/ProjectCard";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { FAQ } from "@/components/FAQ";
import { caseStudies } from "@/content/caseStudies";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

const capabilities = [
  {
    number: "1",
    title: "AI-First Product Design",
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
    items: [
      "Connect interface problems to the decisions people need to make, from evaluating a pilot trip to reviewing an invoice exception.",
      "Frame the wider workflow before refining individual screens, including context, business rules, and the consequences of an action.",
      "Make trade-offs explicit: scanning speed versus detail, automation versus human review, and consistency versus flexibility.",
      "Distinguish design intent, qualitative feedback, and measured outcomes rather than presenting them as interchangeable proof.",
    ],
  },
];

type PreviewMember = { id: number; name: string; role: string };
const previewMembers: PreviewMember[] = [
  { id: 1, name: "Maya Chen", role: "Designer" },
  { id: 2, name: "Jordan Lee", role: "Engineer" },
  { id: 3, name: "Priya Shah", role: "Product manager" },
  { id: 4, name: "Noah Williams", role: "Researcher" },
  { id: 5, name: "Amara Okafor", role: "Engineer" },
];
const previewColumns: DataTableColumn<PreviewMember>[] = [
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
  const [activeCapability, setActiveCapability] = useState(0);
  const heroRef = useRef<HTMLElement>(null);
  const heroBackgroundRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<TrailParticle[]>([]);
  const moveCountRef = useRef(0);
  const rafRef = useRef<number>(0);
  const reduceMotion = usePrefersReducedMotion();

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
        data-hero
        className="relative flex flex-col justify-center items-center px-4 sm:px-6 md:px-14 pt-24 pb-10 sm:min-h-screen sm:pt-24 sm:pb-32 overflow-hidden"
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

        <div className="relative z-10 max-w-6xl mx-auto w-full">

          {/* Top row: badge */}
          <div className="hero-anim-1 flex items-center mb-6 sm:mb-12">
            <span className="inline-flex items-center gap-2 text-[10px] sm:text-[11px] font-medium tracking-[0.14em] uppercase text-white/80 border border-white/25 px-4 sm:px-5 py-1.5 sm:py-2 rounded-full backdrop-blur-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Available for work
            </span>
          </div>

          {/* Display headline */}
          <h1
            className="hero-anim-2 font-[family-name:var(--font-instrument-serif)] leading-[0.88] tracking-[-0.03em] text-white mb-6 sm:mb-10"
            style={{
              fontSize: "clamp(2.4rem, 10.5vw, 9.5rem)",
              textShadow: "0 2px 24px rgba(5,8,18,0.5)",
            }}
          >
            Enterprise UX,<br />
            <em className="italic hero-accent-glow" style={{ color: "var(--accent-light)" }}>Powered</em>{" "}
            by AI.
          </h1>

          {/* Animated horizontal rule */}
          <div className="hero-rule w-full h-px bg-white/25 mb-6 sm:mb-10" />

          {/* Identity and actions stay separate from the experience summary. */}
          <div className="hero-anim-3 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-16">

            {/* Left: name, title, and links */}
            <div className="flex min-w-0 flex-col gap-6">
              <div>
                <p className="text-white text-[22px] sm:text-[28px] md:text-[32px] font-semibold leading-tight tracking-tight mb-1">
                  Akhil Vanga
                </p>
                <p className="text-[13px] leading-relaxed sm:text-[15px]" style={{ color: "var(--accent-light)" }}>
                  Senior UX &amp; AI-First Product Designer
                </p>
                <p className="mt-1 text-[12px] text-white/60 sm:text-[13px]">
                  Sacramento, California
                </p>
              </div>

              <div className="grid grid-cols-2 gap-x-5 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
                <Link
                  href="/ux-architect"
                  className="flex min-h-12 min-w-0 items-center justify-between gap-2 border-b border-white/25 py-3 text-xs font-semibold text-white transition-colors hover:text-[var(--accent-light)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:inline-flex sm:justify-center sm:rounded-full sm:border-0 sm:bg-white sm:px-7 sm:py-3.5 sm:text-[13px] sm:tracking-[0.04em] sm:text-[var(--black)] sm:transition-all sm:duration-300 sm:hover:scale-[1.02] sm:hover:bg-white/90 sm:hover:text-[var(--black)]"
                >
                  Try UX Architect
                  <ArrowUpRight className="size-3.5 shrink-0 text-[var(--accent-light)] sm:size-4 sm:text-current" aria-hidden="true" />
                </Link>
                <Link
                  href="/design-system"
                  className="flex min-h-12 min-w-0 items-center justify-between gap-2 border-b border-white/25 py-3 text-xs font-semibold text-white transition-colors hover:text-[var(--accent-light)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:inline-flex sm:justify-center sm:rounded-full sm:border sm:border-white/30 sm:bg-white/10 sm:px-7 sm:py-3.5 sm:text-[13px] sm:tracking-[0.04em] sm:backdrop-blur-sm sm:transition-all sm:duration-300 sm:hover:border-white/50 sm:hover:bg-white/20 sm:hover:text-white"
                >
                  Design System
                  <ArrowUpRight className="size-3.5 shrink-0 text-[var(--accent-light)] sm:hidden" aria-hidden="true" />
                </Link>
                <a
                  href="#work"
                  className="flex min-h-12 min-w-0 items-center justify-between gap-2 border-b border-white/25 py-3 text-xs font-semibold text-white transition-colors hover:text-[var(--accent-light)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:inline-flex sm:justify-center sm:rounded-full sm:border sm:border-white/30 sm:bg-white/10 sm:px-7 sm:py-3.5 sm:text-[13px] sm:tracking-[0.04em] sm:backdrop-blur-sm sm:transition-all sm:duration-300 sm:hover:border-white/50 sm:hover:bg-white/20 sm:hover:text-white"
                >
                  View my work
                  <ArrowDown className="size-3.5 shrink-0 text-[var(--accent-light)] sm:text-current" aria-hidden="true" />
                </a>
                <a
                  href="#contact"
                  className="flex min-h-12 min-w-0 items-center justify-between gap-2 border-b border-white/25 py-3 text-xs font-semibold text-white transition-colors hover:text-[var(--accent-light)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:inline-flex sm:justify-start sm:border-0 sm:px-2 sm:text-[13px] sm:font-medium sm:text-white/85 sm:hover:text-white"
                >
                  Get in touch
                  <ArrowDown className="size-3.5 shrink-0 text-[var(--accent-light)] sm:hidden" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Right: experience and focus */}
            <dl className="min-w-0 divide-y divide-white/15 border-y border-white/15">
              {[
                { value: "12+ years", label: "Experience" },
                { value: "End-to-end", label: "Design ownership" },
                { value: "Design + code", label: "Systems thinking" },
              ].map(({ value, label }) => (
                <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5 sm:py-4">
                  <dt className="text-[10px] font-medium uppercase tracking-[0.1em] text-white/60 sm:text-[11px]">
                    {label}
                  </dt>
                  <dd className="text-[16px] font-medium leading-snug text-white sm:text-[18px]">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="hero-anim-4 hero-scroll-indicator absolute bottom-10 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 sm:flex">
          <span className="text-[9px] tracking-[0.2em] uppercase text-white/30">Scroll</span>
          <div className="hero-scroll-line w-px h-10 bg-gradient-to-b from-white/25 to-transparent" />
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          HOW I WORK: capability tabs
          ═══════════════════════════════════════════════════ */}
      <section className="py-16 sm:py-24 md:py-32 px-4 sm:px-6 md:px-14 border-t border-[var(--border)] relative overflow-hidden">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full pointer-events-none opacity-30" style={{ background: 'radial-gradient(circle, rgba(75,163,227,0.15) 0%, transparent 70%)' }} />
        <div className="max-w-[var(--max-w)] mx-auto relative z-10">
          <Reveal>
            <h2 className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[var(--accent-light)] mb-4">
              How I Approach Complex Work
            </h2>
          </Reveal>

          <Reveal delay={1}>
            <p className="text-[14px] sm:text-[16px] text-[var(--ink2)] leading-[1.85] max-w-2xl mb-10 sm:mb-16">
              For more than 12 years, I&apos;ve designed products across aviation, healthcare, and
              government. I work across research, interaction design, and front-end development,
              and I use AI where it helps solve a real product problem.
            </p>
          </Reveal>

          {/* Tabs + content */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            <label className="block lg:hidden">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ink2)]">
                Explore an approach
              </span>
              <select
                value={activeCapability}
                onChange={(event) => setActiveCapability(Number(event.currentTarget.value))}
                className="min-h-12 w-full rounded-lg border border-[var(--border)] bg-white px-4 text-base text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                {capabilities.map((capability, index) => (
                  <option key={capability.title} value={index}>{capability.title}</option>
                ))}
              </select>
            </label>
            {/* Tab selectors */}
            <div className="hidden lg:col-span-4 lg:block">
              {capabilities.map((cap, i) => (
                <Reveal key={i} delay={Math.min(i + 1, 4)}>
                  <button
                    onClick={() => setActiveCapability(i)}
                    className={`w-full text-left px-6 py-5 border-l-2 transition-all duration-300 group ${
                      activeCapability === i
                        ? "border-[var(--accent-light)] bg-[var(--accent-light)]/8"
                        : "border-transparent hover:border-[var(--border)] hover:bg-[var(--accent-light)]/5"
                    }`}
                  >
                    <span className={`block text-[15px] font-semibold transition-colors ${
                      activeCapability === i ? "text-[var(--black)]" : "text-[var(--ink2)] group-hover:text-[var(--black)]"
                    }`}>
                      {cap.title}
                    </span>
                  </button>
                </Reveal>
              ))}
            </div>

            {/* Active content */}
            <div className="lg:col-span-8">
              <div className="space-y-6">
                <h3 className="font-[family-name:var(--font-instrument-serif)] text-[22px] sm:text-[28px] md:text-[34px] leading-[1.1] tracking-[-0.02em] text-[var(--black)] mb-6 sm:mb-8 uppercase">
                  {capabilities[activeCapability].title}
                </h3>
                <div className="space-y-5">
                  {capabilities[activeCapability].items.map((item, i) => (
                    <div
                      key={`${activeCapability}-${i}`}
                      className="flex items-start gap-3 sm:gap-4 p-3.5 sm:p-5 rounded-lg border border-[var(--border)] bg-[var(--white)] hover:bg-[var(--accent-light)]/5 hover:border-[var(--accent-light)]/30 hover:-translate-y-0.5 transition-all duration-300"
                      style={{ animationDelay: `${i * 80}ms` }}
                    >
                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[var(--accent-light)]/8 border border-[var(--accent-light)]/20 flex items-center justify-center shrink-0 mt-0.5">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                          <path d="M2 7h10M8 3l4 4-4 4" stroke="var(--accent-light)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </div>
                      <p className="text-[13px] sm:text-[14px] md:text-[15px] text-[var(--ink2)] leading-[1.75]">
                        {item}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="product-ownership"
        aria-labelledby="product-ownership-title"
        className="scroll-mt-24 border-t border-[var(--border)] bg-[var(--surface)] px-4 py-16 sm:px-6 sm:py-24 md:px-14"
      >
        <div className="mx-auto max-w-[var(--max-w)]">
          <Reveal>
            <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
              Product Ownership in Practice
            </p>
            <h2
              id="product-ownership-title"
              className="mb-6 max-w-3xl font-[family-name:var(--font-instrument-serif)] text-[clamp(2rem,3.8vw,3.375rem)] leading-[1.07] tracking-[-0.025em] text-[var(--black)]"
            >
              From idea to a working <em className="italic text-[var(--accent)]">AI product.</em>
            </h2>
            <p className="mb-8 max-w-3xl text-[14px] leading-[1.85] text-[var(--ink2)] sm:text-[16px]">
              I designed and built UX Architect, from deciding what it should do to connecting it
              to an AI service. The project includes the interface, the generation flow, and the
              practical limits needed to run it.
            </p>
          </Reveal>

          <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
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
                <div className="h-full rounded-xl border border-[var(--border)] bg-[var(--white)] p-5 sm:p-7">
                  <h3 className="mb-3 text-[16px] font-semibold text-[var(--ink)]">{item.title}</h3>
                  <p className="text-[14px] leading-[1.85] text-[var(--ink2)]">{item.body}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal>
            <div className="mt-8 flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:justify-between">
              <p className="max-w-2xl text-[14px] leading-[1.85] text-[var(--ink2)]">
                I&apos;m looking for Product Owner, senior design, and hands-on UX lead roles. The
                next step for UX Architect is to test whether people can turn a generated brief
                into useful work. Adoption and business impact have not been measured.
              </p>
              <Link
                href="/ux-architect"
                className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-[12px] font-semibold text-white transition-colors hover:bg-[var(--accent-dark)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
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
      <section id="about" className="py-16 sm:py-24 md:py-32 px-4 sm:px-6 md:px-14 border-t border-[var(--border)] relative overflow-hidden" style={{ background: 'linear-gradient(160deg, #E3F0FC 0%, #F0F7FD 40%, #EAF2FB 100%)' }}>
        <div className="max-w-[var(--max-w)] mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 sm:gap-16 lg:gap-24">
            {/* Left: introduction */}
            <div>
              <Reveal>
                <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[var(--accent-light)] mb-4">
                  About Me
                </p>
              </Reveal>

              <Reveal delay={1}>
                <h2 className="font-[family-name:var(--font-instrument-serif)] text-[clamp(2rem,3.8vw,3.375rem)] leading-[1.07] tracking-[-0.025em] text-[var(--black)] mb-8">
                  Hi, I&apos;m <em className="italic text-[var(--accent-light)]">Akhil.</em>
                </h2>
              </Reveal>

              <Reveal delay={2}>
                <p className="text-[16px] text-[var(--ink2)] leading-[1.85] mb-6">
                  I&apos;m a UX and product designer in Sacramento, California. I work on enterprise
                  tools and AI-assisted products, with a focus on making complex tasks easier to
                  understand and leaving important decisions with the people who use them.
                </p>
              </Reveal>

              <Reveal delay={3}>
                <p className="text-[16px] text-[var(--ink2)] leading-[1.85] mb-10">
                  I have more than 12 years of experience across aviation, healthcare, and government.
                  I&apos;ve often been the individual designer responsible for carrying work from early
                  discovery through delivery. I&apos;m now looking for staff-level individual contributor,
                  hands-on UX lead, or Product Owner roles.
                </p>
              </Reveal>

              {/* Contact info */}
              <Reveal delay={4}>
                <div className="flex flex-col sm:flex-row gap-6 pt-6 border-t border-[var(--border)]">
                  <div>
                    <p className="text-[10px] font-semibold tracking-[0.12em] uppercase text-[var(--ink3)] mb-1.5">Phone</p>
                    <a href="tel:+13413457337" className="text-[15px] text-[var(--ink)] font-medium hover:text-[var(--accent)] transition-colors">
                      +1 (341) 345-7337
                    </a>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold tracking-[0.12em] uppercase text-[var(--ink3)] mb-1.5">Email</p>
                    <a href="mailto:akhil.vang@gmail.com" className="text-[15px] text-[var(--ink)] font-medium hover:text-[var(--accent)] transition-colors">
                      akhil.vang@gmail.com
                    </a>
                  </div>
                </div>
              </Reveal>
            </div>

            {/* Right: experience and capabilities */}
            <div className="flex flex-col justify-center">
              <Reveal delay={2}>
                <ul aria-label="Experience and capabilities" className="grid gap-3">
                  {[
                    { title: "Years of experience", detail: "Complex enterprise UX", Icon: null },
                    { title: "Product ownership", detail: "From concept to delivery", Icon: Workflow },
                    { title: "Design systems", detail: "Reusable foundations, built in code", Icon: Code2 },
                  ].map(({ title, detail, Icon }) => (
                    <li key={title} className="flex min-w-0 items-center gap-4 rounded-xl border border-[var(--border)] bg-white/80 p-4 sm:p-5">
                      <div className="grid size-12 shrink-0 place-items-center rounded-lg bg-[var(--accent)]/10 text-[var(--accent)]">
                        {Icon ? (
                          <Icon className="size-6" aria-hidden="true" />
                        ) : (
                          <span className="text-[18px] font-semibold leading-none tabular-nums">
                            <AnimatedCounter end={12} suffix="+" />
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold leading-snug text-[var(--ink)] sm:text-[15px]">
                          {title}
                        </p>
                        <p className="mt-1 text-[12px] leading-relaxed text-[var(--ink2)] sm:text-[13px]">
                          {detail}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </Reveal>

              {/* Portrait photo */}
              <Reveal delay={3}>
                <div className="mt-4 relative flex items-start justify-center md:justify-start md:-ml-4">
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
                    className="absolute inset-[-16px] bg-gradient-to-br from-[#4BA3E3]/30 via-[#1A7DD4]/20 to-[#0C3A5E]/25"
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
                      sizes="(min-width: 1280px) 552px, (min-width: 1024px) 45vw, 100vw"
                      className="object-cover object-[50%_25%]"
                    />
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          DESIGN SYSTEM: reusable component library
          ═══════════════════════════════════════════════════ */}
      <section
        id="design-system"
        className="relative overflow-hidden border-t border-[var(--border)] px-4 py-16 sm:px-6 sm:py-24 md:px-14 md:py-28"
        style={{ background: "linear-gradient(160deg, #F6FAFF 0%, #EAF2FB 100%)" }}
      >
        <div className="relative mx-auto grid max-w-[var(--max-w)] grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
          <div className="min-w-0">
            <Reveal>
              <p className="mb-4 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-light)]">
                <span className="h-2 w-2 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                Open React component library
              </p>
            </Reveal>

            <Reveal delay={1}>
              <h2 className="mb-6 font-[family-name:var(--font-instrument-serif)] text-[clamp(2rem,3.8vw,3.375rem)] leading-[1.07] tracking-[-0.025em] text-[var(--black)]">
                A design system <em className="italic text-[var(--accent-light)]">you can build on.</em>
              </h2>
            </Reveal>

            <Reveal delay={2}>
              <p className="mb-8 max-w-xl text-[15px] leading-[1.85] text-[var(--ink2)] sm:text-[16px]">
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
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-[var(--accent-dark)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] sm:w-fit"
                >
                  Explore the design system
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </a>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Design system highlights">
                  <span className="rounded-full border border-[var(--border)] bg-white/70 px-3 py-1.5 text-[11px] font-medium text-[var(--ink2)]">30 catalog entries</span>
                  <span className="rounded-full border border-[var(--border)] bg-white/70 px-3 py-1.5 text-[11px] font-medium text-[var(--ink2)]">React + TypeScript</span>
                  <span className="rounded-full border border-[var(--border)] bg-white/70 px-3 py-1.5 text-[11px] font-medium text-[var(--ink2)]">MIT licensed</span>
                </div>
              </div>
            </Reveal>
          </div>

          <Reveal delay={2} direction="scale" className="min-w-0">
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
                searchPlaceholder="Search names or roles"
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
      <section id="work" className="py-16 sm:py-24 md:py-32 px-4 sm:px-6 md:px-14 border-t border-[var(--border)] relative overflow-hidden">
        <div className="max-w-[var(--max-w)] mx-auto">
          <Reveal>
            <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[var(--accent-light)] mb-4">
              Featured Projects
            </p>
          </Reveal>

          <Reveal delay={1}>
            <h2 className="font-[family-name:var(--font-instrument-serif)] text-[clamp(2rem,3.8vw,3.375rem)] leading-[1.07] tracking-[-0.025em] text-[var(--black)] mb-5">
              Case studies in{" "}
              <em className="italic text-[var(--accent-light)]">enterprise UX.</em>
            </h2>
          </Reveal>

          <Reveal delay={2}>
            <p className="text-[14px] sm:text-[16px] text-[var(--ink2)] leading-[1.85] max-w-2xl mb-10 sm:mb-16">
              One project focuses on pilot scheduling. The other explores AI-assisted contract and
              invoice review. Each case study explains my role, the decisions I made, and what the
              available evidence can and cannot tell us.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-8">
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
          LET'S WORK TOGETHER: contact form
          ═══════════════════════════════════════════════════ */}
      <section
        id="contact"
        className="relative py-16 sm:py-24 md:py-32 px-4 sm:px-6 md:px-14 overflow-hidden"
        style={{ background: "linear-gradient(165deg, #0B1929 0%, #0F2847 50%, #0C3A5E 100%)" }}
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 sm:gap-16 lg:gap-24">
            <div>
              <Reveal>
                <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[var(--accent-light)] mb-4">
                  Let&apos;s Work Together
                </p>
              </Reveal>
              <Reveal delay={1}>
                <h2 className="font-[family-name:var(--font-instrument-serif)] text-[clamp(2rem,5vw,4rem)] leading-[1.05] tracking-[-0.02em] text-white mb-6">
                  Let&apos;s build something{" "}
                  <em className="italic text-[var(--accent-light)]">impactful</em> together.
                </h2>
              </Reveal>
              <Reveal delay={2}>
                <p className="text-[16px] text-white/45 leading-relaxed mb-10">
                  I&apos;m looking for staff-level design, hands-on UX lead, and Product Owner roles.
                  If you&apos;re working on an enterprise product or an AI experience, I&apos;d be glad to
                  hear what you&apos;re building.
                </p>
              </Reveal>

              <Reveal delay={3}>
                <div className="space-y-5">
                  <div>
                    <p className="text-[10px] font-semibold tracking-[0.12em] uppercase text-white/25 mb-1.5">Email</p>
                    <a href="mailto:akhil.vang@gmail.com" className="text-[16px] text-white/80 hover:text-white transition-colors">
                      akhil.vang@gmail.com
                    </a>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold tracking-[0.12em] uppercase text-white/25 mb-1.5">Phone</p>
                    <a href="tel:+13413457337" className="text-[16px] text-white/80 hover:text-white transition-colors">
                      +1 (341) 345-7337
                    </a>
                  </div>
                </div>
              </Reveal>
            </div>

            {/* Right: form */}
            <div>
              <Reveal delay={2}>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const name = (form.elements.namedItem("name") as HTMLInputElement).value;
                    const email = (form.elements.namedItem("email") as HTMLInputElement).value;
                    const service = (form.elements.namedItem("service") as HTMLInputElement).value;
                    const message = (form.elements.namedItem("message") as HTMLTextAreaElement).value;
                    window.location.href = `mailto:akhil.vang@gmail.com?subject=Portfolio Inquiry from ${encodeURIComponent(name)}&body=${encodeURIComponent(`Name: ${name}\nEmail: ${email}\nService: ${service}\n\n${message}`)}`;
                  }}
                  className="space-y-5"
                >
                  <div>
                    <label htmlFor="name" className="block text-[11px] font-semibold tracking-[0.1em] uppercase text-white/30 mb-2">
                      Name
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      required
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3.5 text-[14px] text-white placeholder:text-white/20 focus:outline-none focus:border-[var(--accent-light)]/50 focus:bg-white/8 transition-all"
                      placeholder="Your name"
                    />
                  </div>
                  <div>
                    <label htmlFor="email" className="block text-[11px] font-semibold tracking-[0.1em] uppercase text-white/30 mb-2">
                      Email
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      required
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3.5 text-[14px] text-white placeholder:text-white/20 focus:outline-none focus:border-[var(--accent-light)]/50 focus:bg-white/8 transition-all"
                      placeholder="your@email.com"
                    />
                  </div>
                  <div>
                    <label htmlFor="service" className="block text-[11px] font-semibold tracking-[0.1em] uppercase text-white/30 mb-2">
                      Service Needed
                    </label>
                    <input
                      type="text"
                      id="service"
                      name="service"
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3.5 text-[14px] text-white placeholder:text-white/20 focus:outline-none focus:border-[var(--accent-light)]/50 focus:bg-white/8 transition-all"
                      placeholder="e.g. Product Design, Design System, UX Audit"
                    />
                  </div>
                  <div>
                    <label htmlFor="message" className="block text-[11px] font-semibold tracking-[0.1em] uppercase text-white/30 mb-2">
                      Message
                    </label>
                    <textarea
                      id="message"
                      name="message"
                      rows={4}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3.5 text-[14px] text-white placeholder:text-white/20 focus:outline-none focus:border-[var(--accent-light)]/50 focus:bg-white/8 transition-all resize-none"
                      placeholder="What can I help you with..."
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-4 bg-white text-[var(--black)] text-[13px] font-semibold tracking-[0.08em] uppercase rounded-lg hover:bg-white/90 transition-all duration-300 hover:scale-[1.01]"
                  >
                    Open email draft
                  </button>
                  <p className="text-[12px] leading-relaxed text-white/60">
                    Opens your email app with these details. Review and send the message there,
                    or email akhil.vang@gmail.com directly.
                  </p>
                </form>
              </Reveal>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
