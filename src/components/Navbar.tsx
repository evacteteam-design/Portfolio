"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { setMusic } from "@/lib/island/game/audio";
import { DriftEntryDialog } from "./DriftEntryDialog";

function navLabel(label: string, href: string) {
  if (href !== "/drift") return label;
  return <><span className="sr-only">{label}</span><span className="drift-word" aria-hidden="true">
    {Array.from(label, (letter, index) => <span key={index} style={{ animationDelay: `${index * 85}ms` }}>{letter}</span>)}
  </span></>;
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [driftDialog, setDriftDialog] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const desktop = window.matchMedia("(min-width: 48rem)");
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [menuOpen]);

  const showLight = !scrolled;
  const driftGlow = showLight
    ? "whitespace-nowrap text-white [text-shadow:0_0_5px_var(--color-drift-nav-glow-inner),0_0_14px_var(--color-drift-nav-glow-outer)]"
    : "whitespace-nowrap text-[var(--color-drift-nav-ink)] [text-shadow:0_0_8px_var(--color-drift-nav-glow-light)]";
  const links = [
    { label: "Work", href: "/#work" },
    { label: "About", href: "/#about" },
    { label: "Design System", href: "/design-system" },
    { label: "Planner", href: "/planner" },
    { label: "Drift", href: "/drift" },
    { label: "Contact", href: "/#contact" },
  ];

  // The island is heavy, so confirm before leaving the page (modified clicks still open normally).
  const onLinkClick = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    setMenuOpen(false);
    if (href !== "/drift") return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    setDriftDialog(true);
  };

  if (pathname.startsWith("/work/") || pathname === "/drift" || pathname.startsWith("/drift/")) return null;

  return (
    <nav
      aria-label="Portfolio"
      className={`fixed top-0 left-0 right-0 z-50 h-14 sm:h-16 px-4 sm:px-6 md:px-14 flex items-center justify-between transition-all duration-500 ${
        !showLight
          ? "bg-[var(--white)]/95 backdrop-blur-xl border-b border-[var(--border)] shadow-sm shadow-[var(--accent-light)]/5"
          : "portfolio-nav-wash bg-transparent"
      }`}
    >
      <Link
        href="/"
        className={`relative shrink-0 text-[length:var(--type-size-body)] font-medium tracking-tight transition-all duration-300 hover:opacity-60 ${
          showLight ? "text-white/90" : "text-[var(--ink)]"
        }`}
      >
        Akhil Vanga
      </Link>

      <div className="relative hidden items-center gap-6 md:flex lg:gap-8">
        {links.map(({ label, href }) => (
          <Link
            key={label}
            href={href}
            onClick={(event) => onLinkClick(event, href)}
            className={`whitespace-nowrap text-[length:var(--type-size-body-sm)] font-semibold transition-colors duration-300 ${
              href === "/drift" ? driftGlow : showLight
                ? "text-white/75 hover:text-white"
                : "text-[var(--ink3)] hover:text-[var(--ink)]"
            }`}
          >
            {navLabel(label, href)}
          </Link>
        ))}
      </div>

      <button
        ref={menuButtonRef}
        type="button"
        className={`relative grid h-10 w-10 place-items-center rounded-lg transition-colors md:hidden ${
          showLight ? "text-white hover:bg-white/10" : "text-[var(--ink)] hover:bg-black/5"
        }`}
        aria-label={menuOpen ? "Close navigation" : "Open navigation"}
        aria-expanded={menuOpen}
        aria-controls={menuOpen ? "mobile-navigation" : undefined}
        onClick={() => setMenuOpen((open) => !open)}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          {menuOpen ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>

      {menuOpen && (
        <div
          id="mobile-navigation"
          data-lenis-prevent=""
          className={`fixed inset-x-0 top-14 z-50 grid max-h-[calc(100dvh-3.5rem)] gap-1 overflow-y-auto overscroll-contain border-b p-3 shadow-xl sm:top-16 sm:max-h-[calc(100dvh-4rem)] md:hidden ${
            showLight
              ? "border-white/10 bg-[var(--black)]/95 text-white backdrop-blur-xl"
              : "border-[var(--border)] bg-[var(--white)]/98 text-[var(--ink)] backdrop-blur-xl"
          }`}
        >
          {links.map(({ label, href }) => (
            <Link
              key={label}
              href={href}
              className={`rounded-lg px-4 py-3 text-sm font-semibold transition-colors hover:bg-white/10 ${href === "/drift" ? driftGlow : ""}`}
              onClick={(event) => onLinkClick(event, href)}
            >
              {navLabel(label, href)}
            </Link>
          ))}
        </div>
      )}

      <DriftEntryDialog
        open={driftDialog}
        onClose={() => setDriftDialog(false)}
        onEnter={() => {
          setDriftDialog(false);
          void setMusic(true).catch(() => {});
          router.push("/drift");
        }}
      />
    </nav>
  );
}
