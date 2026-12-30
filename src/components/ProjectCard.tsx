import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { FeaturedProject, PreviewCrop } from "@/content/projects";
import { caseStudyImageSize } from "@/lib/case-study-images";
import styles from "./project-preview.module.css";

function ScreenshotDetail({ src, crop }: { src: string; crop: PreviewCrop }) {
  const [left, top, width, height] = crop;
  const size = caseStudyImageSize(src);
  return (
    <span className={styles.detail} style={{ aspectRatio: width / height, flex: width }}>
      <Image src={src} alt="" {...size} unoptimized style={{
        width: `${100 * size.width / width}%`,
        transform: `translate(-${100 * left / size.width}%, -${100 * top / size.height}%)`,
      }} />
    </span>
  );
}

export function ProjectPreview({ slug, preview }: FeaturedProject) {
  // Keep size containment off the link, which shares its rows with the work grid.
  return (
    <div className="@container">
      <span className="sr-only" id={`${slug}-preview`}>{preview.description}</span>
      <div className={styles.preview} data-project={slug}>
        <div className={styles.context}>
          <ScreenshotDetail src={preview.image} crop={preview.context} />
        </div>
        {(["wide", "compact"] as const).map(mode => (
          <div key={mode} className={`${styles.focus} ${styles[mode]}`}>
            {preview[mode].map(crop => (
              <ScreenshotDetail key={`${crop[0]}-${crop[1]}`} src={preview.image} crop={crop} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProjectCard({ project }: { project: FeaturedProject }) {
  return (
    <div className="min-w-0">
      <Link
        href={`/work/${project.slug}`}
        aria-label={`Read the ${project.title} case study`}
        aria-describedby={`${project.slug}-preview`}
        className="group relative block border-t border-[var(--border)] pt-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
      >
        <div>
          <p className="home-detail font-medium text-[var(--ink2)]">
            {project.client} · {project.title} · <span className="whitespace-nowrap">{project.year}</span>
          </p>
          <h3 className="mt-2 mb-5 home-heading text-balance text-[var(--black)]">
            {project.subtitle}
          </h3>
        </div>
        <ProjectPreview {...project} />
        <p className="mt-5 max-w-[60ch] home-copy text-[var(--ink2)]">
          {project.summary}
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 home-detail font-medium max-[26rem]:flex-col max-[26rem]:items-start">
          <span className="text-[var(--ink2)]">{project.role}</span>
          <span className="flex items-center gap-2 text-[var(--accent)]">
            Read case study <ArrowRight aria-hidden="true" className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
          </span>
        </div>
      </Link>
    </div>
  );
}
