"use client";

import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Copy, Plus } from "lucide-react";
import { DataTable, type DataTableColumn } from "@akhil-vanga/design-system";
import { Reveal } from "@/components/Reveal";
import { ProjectCard } from "@/components/ProjectCard";
import { ARRIVAL_ART } from "@/lib/island/assets";
import { SampleScreens } from "@/components/BriefPreview";
import product from "./product-story.module.css";
import { featuredProjects } from "@/content/projects";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

const capabilities = [
  {
    title: "Research and testing",
    summary: "I ask people to walk me through the last time they did the job.",
    detail: "I’m curious about the spreadsheet they keep open or the number they write down before switching screens. When I test a prototype, I give them that same task and watch for the workaround.",
  },
  {
    title: "Setting priorities",
    summary: "When we need to cut scope, I ask what people would have to do by hand.",
    detail: "I walk through the shorter version with the team. If it leaves someone copying figures into a spreadsheet every day, I’ll make the case for keeping that step and finding a different cut.",
  },
  {
    title: "Designing with AI",
    summary: "I start by asking what a wrong answer would cost the person using it.",
    detail: "That changes how much the software should do on its own. When someone needs to check a suggestion, I want them to see where it came from, correct it and carry on with their work.",
  },
  {
    title: "Working with engineers",
    summary: "When a design is hard to explain in a mockup, I build a small working version.",
    detail: "If you edit a row in a long table and press Escape, where should the keyboard focus go? I like to try those interactions with an engineer while we can still change the design.",
  },
];

function CapabilityRow({ capability }: { capability: (typeof capabilities)[number] }) {
  return (
    <details className="capability-row group border-b border-[var(--border)]">
      <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_1.5rem] items-start gap-x-3 py-6 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:gap-x-5 sm:py-7 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="home-heading block text-[var(--black)] transition-colors group-hover:text-[var(--accent)]">{capability.title}</span>
          <span className="home-copy mt-1.5 block max-w-[68ch] text-[var(--ink2)]">{capability.summary}</span>
        </span>
        <Plus aria-hidden="true" className="mt-1 size-5 text-[var(--accent)] transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none" />
      </summary>
      <p className="home-copy max-w-[68ch] pb-7 pr-3 text-[var(--ink)] sm:pr-11">{capability.detail}</p>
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
  const heroRef = useRef<HTMLElement>(null);
  const heroBackgroundRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<TrailParticle[]>([]);
  const moveCountRef = useRef(0);
  const rafRef = useRef<number>(0);
  const reduceMotion = usePrefersReducedMotion();
  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText("akhil.vang@gmail.com");
      setEmailCopyState("copied");
    } catch {
      setEmailCopyState("error");
    }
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
      <section
        ref={heroRef}
        className="home-intro relative flex items-center overflow-hidden px-4 sm:px-6 md:px-14"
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

        <div className="hero-light-source" aria-hidden="true" />
        <div className="hero-light-rays" aria-hidden="true" />
        <div className="absolute inset-0 home-hero-shade" aria-hidden="true" />

        {/* Water trail canvas */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ zIndex: 3 }}
        />

        <div className="relative z-10 mx-auto w-full max-w-[100rem]">
          <h1 className="portfolio-hero-title text-white">
            <span className="intro-line">I design software for</span>{" "}
            <em className="intro-line portfolio-hero-accent">complex decisions.</em>
          </h1>
          <p className="hero-anim-2 mt-6 max-w-[55ch] text-pretty text-white/95 sm:mt-7">
            I’m Akhil Vanga, a senior product designer with 12+ years of experience
            in aviation, healthcare and government. At United Airlines, I led the
            redesign of the tool pilots use to trade trips.
          </p>
          <div className="intro-actions hero-anim-3 mt-8 flex flex-wrap items-center gap-x-7 gap-y-3 sm:mt-10">
            <a href="#work" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-[var(--black)] transition-colors hover:text-[var(--accent-dark)] sm:px-7 sm:py-3.5">
              View my work <ArrowDown className="size-4" aria-hidden="true" />
            </a>
            <a href="#contact" className="inline-flex min-h-12 items-center gap-2 font-semibold text-white underline-offset-4 hover:underline">
              Get in touch <ArrowDown className="size-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      <section id="work" tabIndex={-1} aria-labelledby="selected-work" className="home-section-light home-section-work px-4 sm:px-6 md:px-14">
        <div className="mx-auto max-w-[100rem]">
          <h2 id="selected-work" className="home-title text-[var(--black)] mb-8 md:mb-11">
            Selected <em className="italic text-[var(--accent)]">work.</em>
          </h2>
          <div className="work-list">
            {featuredProjects.map((project, i) => (
              <ProjectCard key={project.slug} project={project} index={i} />
            ))}
          </div>
        </div>
      </section>

      <section id="how-i-work" aria-labelledby="approach-title" className="home-section-light border-t border-[var(--border)] px-4 py-14 sm:px-6 md:px-14 lg:py-20">
        <div className="mx-auto grid max-w-[100rem] gap-10 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] lg:gap-16 2xl:gap-24">
          <Reveal>
            <div className="max-w-3xl">
              <h2 id="approach-title" className="mb-6 home-title text-[var(--black)]">
                How I <em className="italic text-[var(--accent)]">work.</em>
              </h2>
              <p className="home-copy max-w-[54ch] text-[var(--ink)]">
                A detail that looks like clutter to one person can be the first
                thing someone else checks. I spend time with both before I decide
                what to simplify.
              </p>
              <p className="home-copy mt-5 max-w-[54ch] text-[var(--ink2)]">
                I work with product managers and engineers from the first interviews
                through release. Before we ship, I try the task again in the working
                product, using the same examples people showed me.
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

      <section id="independent-projects" aria-labelledby="projects-title" className={`home-section-blue border-t border-[var(--border)] px-4 sm:px-6 md:px-14 ${product.story}`}>
        <div className="mx-auto max-w-[100rem]">
          <Reveal>
            <h2 id="projects-title" className="home-title text-[var(--black)]">
              Independent <em className="text-[var(--accent)]">projects.</em>
            </h2>
          </Reveal>

          <article id="product-ownership" className={product.project}>
            <Reveal className={product.copy}>
              <h3 className="home-heading">Product Planner</h3>
              <p className="home-copy">
                If customers keep calling about refunds, should you build a tracker?
                I’d first ask what the bank can actually tell us once the money leaves our account.
              </p>
              <p className="home-copy">
                I designed and built Planner to help product owners make that call.
                In the sample, turn off bank updates. See why a clearer receipt becomes
                a better first step and how that changes the team’s work.
              </p>
              <p className="home-copy">
                You can bring your own problem, draft a plan with AI or write it yourself.
                Move work out of the first release, edit the screens and take the acceptance criteria into planning.
              </p>
              <div className={product.links}>
                <Link href="/ux-architect#sample-brief">Try the sample plan <ArrowUpRight /></Link>
                <Link href="/ux-architect#start-brief">Open Planner <ArrowUpRight /></Link>
              </div>
            </Reveal>
            <Reveal delay={1} className={product.example}>
              <figure>
                <blockquote>“You said you sent my refund. Why isn’t it in my account?”</blockquote>
                <SampleScreens />
                <figcaption>
                  <span>Find the order</span><span>Check progress</span><span>Report a delay</span>
                </figcaption>
              </figure>
            </Reveal>
          </article>

          <article className={product.project}>
            <Reveal className={product.copy}>
              <h3 className="home-heading">React design system</h3>
              <p className="home-copy">
                I built the components I use on this site in React and TypeScript.
                The table here is a small example. Try sorting by role, then search for a name.
              </p>
              <p className="home-copy">
                The full table has 15 columns. I kept the ID visible as you scroll
                sideways so you can always tell which record you’re looking at.
              </p>
              <div className={product.links}>
                <Link href="/design-system#data-table">Try the full table <ArrowUpRight /></Link>
                <Link href="/design-system">Explore the design system <ArrowUpRight /></Link>
              </div>
            </Reveal>
            <Reveal delay={1} className="av-root team-preview min-w-0">
              <DataTable
                caption="Sample team members"
                searchPlaceholder="Search names, roles or IDs"
                columns={previewColumns}
                rows={previewMembers}
                columnsToggleable={false}
                pageSizeOptions={[3, 5]}
                initialPageSize={3}
              />
            </Reveal>
          </article>

          <article className={product.project}>
            <Reveal className={product.copy}>
              <h3 className="home-heading">Drift</h3>
              <p className="home-copy">
                Would you open a trip on its own page or keep it in the list?
                I built an island game where you can try that decision and one
                from Axiom CI. After each choice, I show you what I picked and why.
              </p>
              <p className="home-copy">
                You can go straight to the first choice or sail in past the dolphins.
                Look out for the ghost ship.
              </p>
              <div className={product.links}>
                <Link href="/drift#decisions" prefetch={false}>Try the decisions <ArrowUpRight /></Link>
                <Link href="/drift" prefetch={false}>Start at sea <ArrowUpRight /></Link>
              </div>
            </Reveal>
            <Reveal delay={1} className={product.island}>
              <Image src={ARRIVAL_ART.haven} alt="Drift’s island, with paths from the pier to the cottage, telescope and lighthouse." fill sizes="(min-width: 1600px) 740px, (min-width: 1024px) 46vw, 100vw" />
            </Reveal>
          </article>
        </div>
      </section>

      <section id="about" aria-labelledby="about-title" className="home-section-light scroll-mt-16 overflow-hidden border-t border-[var(--border)] px-4 py-12 sm:px-6 md:px-14 lg:py-16">
        <div className="mx-auto max-w-[100rem]">
          <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-16">
            <Reveal>
              <h2 id="about-title" className="home-title mb-7 text-[var(--black)]">
                A little <em className="text-[var(--accent)]">about me.</em>
              </h2>
              <div className="home-copy max-w-[60ch] space-y-5 text-[var(--ink)]">
                <p>
                  I live in Sacramento, California. I’ve designed tools for United Airlines,
                  Quest Diagnostics and the Australian government. On several teams I was
                  the only designer, working directly with the people using the software
                  and the engineers building it.
                </p>
                <p>
                  I have a master’s in computer science, and I still like to write code.
                  It’s how I try out an interaction I can’t quite picture yet.
                  It’s also how I ended up building a game for my portfolio.
                </p>
                <p>
                  I’m looking for a senior product design role where I can stay
                  close to users and help decide what the team builds next.
                </p>
              </div>
            </Reveal>

            {/* Portrait photo */}
            <div className="mx-auto w-full max-w-sm lg:max-w-[30rem]">
              <Reveal delay={3}>
                <div className="relative">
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
                      sizes="(min-width: 1024px) 480px, (min-width: 416px) 384px, 100vw"
                      className="home-portrait object-cover object-[50%_25%]"
                    />
                  </div>
                </div>
              </Reveal>
            </div>

          </div>
        </div>
      </section>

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

        <div className="relative z-10 max-w-[100rem] mx-auto">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center lg:gap-16 xl:gap-24">
            <div>
              <Reveal>
                <h2 className="mb-6 max-w-3xl home-title text-white">
                  Let&apos;s <em className="italic text-[var(--accent-light)]">talk.</em>
                </h2>
              </Reveal>
              <Reveal delay={1}>
                <p className="max-w-prose home-copy text-white/80">
                  If you’re hiring a senior product designer, I’d love to hear
                  what your team is working on.
                </p>
                <p className="home-detail mt-4 max-w-[55ch] text-white/75">
                  For full-time roles, I need E-3 sponsorship. I’m also available
                  for contract work through my current employer on a corp-to-corp basis.
                </p>
              </Reveal>
            </div>
            <Reveal delay={1} className="min-w-0 border-t border-white/20 pt-7 lg:border-l lg:border-t-0 lg:py-2 lg:pl-10">
              <a
                href="mailto:akhil.vang@gmail.com"
                className="group inline-flex min-h-11 max-w-full items-center gap-3 home-heading text-white transition-colors hover:text-[var(--accent-light)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-light)]"
              >
                <span className="break-all">akhil.vang@gmail.com</span>
                <ArrowUpRight className="size-5 shrink-0 text-[var(--accent-light)]" aria-hidden="true" />
              </a>
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
                <button
                  type="button"
                  onClick={copyEmail}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/30 px-5 home-detail font-semibold text-white transition-colors hover:border-white/60 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-light)]"
                >
                  <Copy className="size-4" aria-hidden="true" />
                  Copy email
                </button>
                <div className="flex flex-wrap items-center gap-x-6">
                  <a href="tel:+13413457337" className="inline-flex min-h-11 items-center home-detail font-semibold text-white/85 underline decoration-white/40 underline-offset-4 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-light)]">
                    +1 (341) 345-7337
                  </a>
                  <a href="https://www.linkedin.com/in/akvanga/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn (opens in a new tab)" className="inline-flex min-h-11 items-center home-detail font-semibold text-white/85 underline decoration-white/40 underline-offset-4 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-light)]">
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
