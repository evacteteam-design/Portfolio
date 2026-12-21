'use client';
import { usePathname } from "next/navigation";

export function Footer() {
  const pathname = usePathname();
  if (pathname === "/drift" || pathname.startsWith("/drift/")) return null;

  return (
    <footer className="border-t border-[var(--border)] px-4 py-6 sm:px-6 sm:py-8 md:px-14" style={{ background: 'linear-gradient(to bottom, var(--surface), var(--white))' }}>
      <div className="mx-auto max-w-[var(--max-w)]">
        <div className="flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">
          <p className="text-[length:var(--type-size-body-sm)] text-[var(--ink3)]">
            © Copyright {new Date().getFullYear()}. All Rights Reserved by Akhil
          </p>
          <p className="text-[length:var(--type-size-body-sm)] text-[var(--ink3)]">
            Created by <span className="font-medium text-[var(--ink2)]">Akhil Vanga</span>
          </p>
        </div>
      </div>
    </footer>
  );
}


