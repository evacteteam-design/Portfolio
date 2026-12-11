"use client";

import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import type { CaseStudy } from "@/content/caseStudies";

export function ProjectCard({ project, index }: { project: CaseStudy; index: number }) {
  return (
    <Reveal delay={index + 1} direction="up" className={`h-full lg:row-span-3 lg:grid lg:grid-rows-subgrid ${index > 0 ? "lg:border-l lg:border-[var(--border)] lg:pl-10 xl:pl-14" : "lg:pr-10 xl:pr-14"}`}>
      <Link
        href={`/work/${project.slug}`}
        className="group relative flex h-full flex-col border-t border-[var(--border)] pt-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] lg:row-span-3 lg:grid lg:grid-rows-subgrid"
      >
        <div>
          <div className="mb-6 flex items-center justify-between gap-4">
            <p className="font-detail text-[length:var(--type-size-caption)] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
              Case study {String(index + 1).padStart(2, "0")}
            </p>
            <span className="font-detail text-[length:var(--type-size-caption)] text-[var(--ink3)]">{project.year}</span>
          </div>
          {/* Tags */}
          <div className="flex flex-wrap gap-2 mb-5">
            <span className="text-[length:var(--type-size-caption)] font-semibold tracking-[0.1em] uppercase text-[var(--ink3)]">
              {project.client}
            </span>
            <span className="text-[length:var(--type-size-caption)] font-semibold tracking-[0.1em] uppercase text-[var(--ink3)] before:mr-2 before:content-['/']">
              {project.role}
            </span>
          </div>

          <h3 className="text-xl sm:text-2xl md:text-3xl tracking-tight text-[var(--black)] mb-2 sm:mb-3 leading-tight">
            {project.title}
          </h3>
          <p className="text-[length:var(--type-size-body-md)] font-semibold text-[var(--ink)] mb-2 leading-snug">
            {project.subtitle}
          </p>

          <p className="text-[length:var(--type-size-caption)] sm:text-[length:var(--type-size-body-md)] text-[var(--ink2)] leading-relaxed mb-4 sm:mb-6 line-clamp-2">
            {project.lede}
          </p>

        </div>

        <div className="flex gap-4 border-t border-[var(--border)] pt-4 sm:gap-8 sm:pt-5">
          {project.stats.slice(0, 3).map((stat, i) => (
            <div key={i}>
              <p className="font-detail tabular-nums text-xl sm:text-2xl text-[var(--black)]">
                {stat.value}
                {stat.suffix && (
                  <span className="text-sm align-super">{stat.suffix}</span>
                )}
              </p>
              <p className="text-[length:var(--type-size-caption)] text-[var(--ink3)] mt-1 leading-snug max-w-[120px]">
                {stat.description}
              </p>
              {stat.caveat && (
                <p className="mt-1 max-w-[140px] text-[length:var(--type-size-caption)] leading-snug text-[var(--ink2)]">
                  {stat.caveat}
                </p>
              )}
            </div>
          ))}
        </div>

        <div className="mt-6 flex items-center gap-2 text-[length:var(--type-size-caption)] font-medium tracking-[0.06em] uppercase text-[var(--accent)] group-hover:gap-3 transition-all">
          Read case study
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="transition-transform duration-300 group-hover:translate-x-1">
            <path d="M1 7h12M8 2l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
      </Link>
    </Reveal>
  );
}
