import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/Reveal";
import type { ProjectSummary } from "@/content/projects";

export function ProjectCard({ project, index }: { project: ProjectSummary; index: number }) {
  return (
    <Reveal delay={index + 1} className="min-w-0">
      <Link
        href={`/work/${project.slug}`}
        aria-label={`Read the ${project.title} case study`}
        className="group relative block border-t border-[var(--border)] pt-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
      >
        <div>
          <h3 className="text-[clamp(1.7rem,2.55vw,2.6rem)] tracking-tight text-[var(--black)] leading-tight">
            {project.title}
          </h3>
          <p className="mt-1 text-[length:var(--type-size-body-md)] font-medium text-[var(--ink2)]">
            {project.client} · <span className="whitespace-nowrap">{project.year}</span>
          </p>
          <p className="mt-3 mb-5 text-[length:var(--type-size-body)] text-[var(--ink)] leading-snug">
            {project.subtitle}
          </p>
        </div>
        <div className="work-preview">
          <Image src={project.heroScreenUrl} alt="" fill quality={90}
            sizes="(max-width: 1023px) 100vw, (max-width: 1720px) 46vw, 760px" />
        </div>
        <p className="mt-5 max-w-[60ch] text-[length:var(--type-size-body-md)] leading-relaxed text-[var(--ink2)]">
          {project.outcome}
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-[length:var(--type-size-body-sm)] font-medium">
          <span className="text-[var(--ink2)]">{project.role}</span>
          <span className="flex items-center gap-2 text-[var(--accent)]">
            Read case study <ArrowRight aria-hidden="true" className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
          </span>
        </div>
      </Link>
    </Reveal>
  );
}
