"use client";
import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

export function Footer({ onBackToTop }: { onBackToTop: () => void }) {
  const [floating, setFloating] = useState(false);
  useEffect(() => {
    const update = () => setFloating(window.scrollY >= Math.min(window.innerHeight / 3, 300));
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <footer className="site-footer relative border-t border-[var(--border)] px-4 py-6 sm:px-6 sm:py-8 md:px-14">
      <div className="mx-auto max-w-[var(--max-w)]">
        <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center sm:gap-3">
          <p className="text-[length:var(--type-size-body-sm)] text-[var(--ink3)]">
            © {new Date().getFullYear()} All rights reserved.
          </p>
          <p className="text-[length:var(--type-size-body-sm)] text-[var(--ink3)]">
            Designed and built by Akhil Vanga
          </p>
        </div>
      </div>
      <button type="button" className="back-to-top" data-floating={floating} aria-label="Back to top" title="Back to top" onClick={onBackToTop}>
        <ArrowUp size={22} aria-hidden="true" />
      </button>
    </footer>
  );
}


