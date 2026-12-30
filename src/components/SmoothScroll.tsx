"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { Footer } from "./Footer";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const previousPath = useRef(pathname);
  const reduceMotion = usePrefersReducedMotion();
  const scroller = useRef<Lenis | null>(null);
  const island = pathname === "/drift" || pathname.startsWith("/drift/");

  function backToTop() {
    // Preserve deep links like Planner samples and restart keyboard navigation at the top.
    document.getElementById("main-content")?.focus({ preventScroll: true });
    if (scroller.current) scroller.current.scrollTo(0, { duration: .7 });
    else window.scrollTo({ top: 0, behavior: "instant" });
  }

  // Reset only on navigation. A visitor may already have scrolled before hydration.
  useLayoutEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    if (window.location.hash) return;

    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [pathname]);

  useEffect(() => {
    // The island page uses the wheel to zoom, so it opts out of smooth page scrolling.
    if (reduceMotion || island) return;
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      touchMultiplier: 2,
    });
    scroller.current = lenis;

    // Intercept hash-anchor clicks and route through Lenis
    const handleAnchorClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!(e.target instanceof Element)) return;
      const anchor = e.target.closest<HTMLAnchorElement>("a[href]");
      if (!anchor || anchor.hasAttribute("download") || anchor.hasAttribute("data-native-scroll") || (anchor.target && anchor.target !== "_self")) return;

      const url = new URL(anchor.href);
      if (url.origin !== window.location.origin || url.pathname !== pathname || url.search !== window.location.search) return;
      const hash = url.hash;

      if (!hash || hash === "#") return;

      const target = document.getElementById(hash.slice(1));
      if (!target) return;

      e.preventDefault();
      if (window.location.hash !== hash) window.history.pushState(null, "", hash);
      // Ease into the short trip from the hero without changing wheel or touch scrolling.
      if (pathname === "/" && hash === "#work") {
        // Give keyboard navigation the same starting point as a native fragment link.
        if (e.detail === 0) target.focus({ preventScroll: true });
        lenis.scrollTo(target, {
          duration: .95,
          easing: (t: number) => t * t * (3 - 2 * t),
        });
      } else {
        lenis.scrollTo(target);
      }
    };

    document.addEventListener("click", handleAnchorClick);

    let hashFrameId: number | undefined;
    const scrollToHash = () => {
      if (hashFrameId !== undefined) cancelAnimationFrame(hashFrameId);
      hashFrameId = requestAnimationFrame(() => {
        const target = document.getElementById(window.location.hash.slice(1));
        if (target) lenis.scrollTo(target, { immediate: true });
      });
    };
    scrollToHash();
    window.addEventListener("hashchange", scrollToHash);

    let rafId: number;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      if (hashFrameId !== undefined) cancelAnimationFrame(hashFrameId);
      document.removeEventListener("click", handleAnchorClick);
      window.removeEventListener("hashchange", scrollToHash);
      scroller.current = null;
      lenis.destroy();
    };
  }, [pathname, reduceMotion, island]);

  return <>{children}{!island && <Footer onBackToTop={backToTop} />}</>;
}

