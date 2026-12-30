import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { caseStudies, type CaseStudy } from "@/content/caseStudies";
import { featuredProjects } from "@/content/projects";
import { ProjectPreview } from "./ProjectCard";
import { Reveal } from "./Reveal";
import { InvoiceExample, MatchExample, StudyGallery, StudyNav, StudyFigure } from "./StudyControls";
import styles from "./case-study.module.css";

export function CaseStudyPage({ study }: { study: CaseStudy }) {
  const preview = featuredProjects.find(project => project.slug === study.slug);
  const next = caseStudies.find(item => item.slug !== study.slug);
  const isComparison = !!study.beforeAfter?.length;
  const sections = [
    ["ownership", "My role"],
    ...(!isComparison ? [["workflow", "Split view"]] as const : []),
    ["research", isComparison ? "Pilot feedback" : "Sample invoice"],
    ["decisions", "Decisions"],
    ...(isComparison ? [["before-after", "Before & after"]] as const : []),
    ["impact", isComparison ? "Results" : "What shipped"],
  ] as const;

  return (
    <article className={styles.study} style={{ "--study-ink": study.accentDark } as React.CSSProperties}>
      <StudyNav sections={sections} />
      <header id="cs-hero" className={styles.hero}>
        <div className={styles.wrap}>
          <div className={styles.cover}>
            <div className="hero-anim-1">
              <h1>{study.title}</h1>
              <p className={styles.byline}>{study.client} · <span className="whitespace-nowrap">{study.year}</span></p>
              <p className={styles.lede}>{study.lede}</p>
              <p className={styles.finding}>{study.outcome}</p>
              <a className={styles.jump} href="#research">
                {study.tabs ? "Try an invoice review" : "Why I pushed for saved searches"} <ArrowDown aria-hidden="true" />
              </a>
            </div>
            <div className="hero-anim-2">
              {preview && <div className={styles.phonePreview}>
                <ProjectPreview {...preview} />
                <p>{preview.slug === "axiom-ci" ? "The CA$200 labour charge links to page 2 of the invoice." : "V5031 starts at 5 am on March 19, while another trip is still on the calendar."}</p>
                <StudyFigure image={preview.preview.image} alt={preview.preview.description} zoomAt={preview.slug === "axiom-ci" ? study.heroZoomAt : [1420, 550]} />
              </div>}
              <div className={preview ? styles.desktopPreview : undefined}>
                <StudyFigure priority image={study.heroScreenUrl} alt={study.heroScreenCaption} zoomAt={study.heroZoomAt} />
              </div>
            </div>
          </div>
          <dl className={`${styles.facts} hero-anim-3`}>
            {[
              ["My role", study.role], [study.timing.label, study.timing.value],
              ["Who it’s for", study.users], ["Platform", study.platform],
            ].map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        </div>
      </header>

      <div className={styles.wrap}>
        <section id="ownership" className={styles.split}>
          <Reveal>
            <h2 id="context">{study.question}</h2>
            <p>{study.context}</p>
          </Reveal>
          <Reveal delay={1}>
            {study.ownership.map(item => (
              <div className={styles.note} key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </div>
            ))}
          </Reveal>
        </section>

        {study.tabs && (
          <section id="workflow" className={styles.workflow}>
            <div className={styles.split}>
              <h2>Why I kept the document in view</h2>
              <p>{study.workflowIntro}</p>
            </div>
            <StudyGallery key={study.slug} screens={study.tabs} />
          </section>
        )}

        <section id="research" className={study.invoiceLines ? styles.review : styles.split}>
          <Reveal>
            <h2>{study.researchTitle}</h2>
            <p>{study.research}</p>
            {study.researchResponse && <p>{study.researchResponse}</p>}
          </Reveal>
          <Reveal delay={study.invoiceLines ? 0 : 1}>
            {study.invoiceLines && <InvoiceExample lines={study.invoiceLines} />}
            {study.researchScreen && <StudyFigure {...study.researchScreen} />}
          </Reveal>
        </section>
      </div>

      <section id="decisions" className={styles.decisions}>
        <div className={styles.wrap}>
          <Reveal>
            <h2>{study.decisionsTitle}</h2>
          </Reveal>
          {study.decisions.map(decision => (
            <div className={styles.decision} key={decision.title}>
              <Reveal>
                <h3>{decision.title}</h3>
                {decision.body.map(p => <p key={p}>{p}</p>)}
              </Reveal>
              <Reveal delay={1}>
                {decision.matchPreview ? (
                  <MatchExample screen={decision} proposal={decision.matchPreview} />
                ) : (
                  <StudyFigure mobileDetail={decision.mobileDetail} image={decision.image} alt={decision.alt} caption={decision.caption}
                    detail={decision.detail} zoomAt={decision.zoomAt} rowExample={decision.rowExample} />
                )}
              </Reveal>
            </div>
          ))}
        </div>
      </section>

      {study.beforeAfter && (
        <section id="before-after" className={`${styles.gallery} ${styles.wrap}`}>
          <h2>Before and after the redesign</h2>
          <StudyGallery key={study.slug} pairs={study.beforeAfter} />
        </section>
      )}

      <section id="impact" className={styles.evidence}>
        <div className={`${styles.wrap} ${styles.split}`}>
          <div>
            <h2>{study.evidenceTitle}</h2>
            <p>{study.evidenceNote}</p>
          </div>
          <div>
            <div className={styles.note}>
              <h3>What stayed with me</h3>
              <p>{study.reflection}</p>
            </div>
            <div className={styles.note}>
              <h3>{isComparison ? "What I’d measure next" : "How I’d test the new warning"}</h3>
              <p>{study.measurementPlan}</p>
            </div>
          </div>
        </div>
        <div className={`${styles.wrap} ${styles.end}`}>
          <Link href="/#contact">Get in touch</Link>
          {next && <Link href={`/work/${next.slug}`}>Next study · {next.title} <ArrowRight aria-hidden="true" /></Link>}
        </div>
      </section>
    </article>
  );
}
