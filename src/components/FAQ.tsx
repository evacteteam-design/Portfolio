"use client";

import { useState } from "react";
import { ArrowDown, Plus } from "lucide-react";
import { Reveal } from "@/components/Reveal";

const faqs = [
  {
    q: "What services do you offer?",
    a: "I work on enterprise product design, from early problem framing and research through interaction design and implementation. I also build React and TypeScript components and work on AI-assisted products.",
  },
  {
    q: "How does the design process work?",
    a: "I start by understanding what people need to do and what constraints the product has. Then I map the workflow, test important interactions, and document the states engineers need to build. I use AI to explore ideas, but decisions still need evidence and judgment.",
  },
  {
    q: "What kinds of roles are you looking for?",
    a: "I am looking for staff-level individual contributor, hands-on UX lead, and Product Owner roles. Building UX Architect gave me a chance to take a product from definition through implementation, including the operational decisions behind it.",
  },
  {
    q: "What makes you a fit for Product Owner opportunities?",
    a: "I designed and built UX Architect, including its user flow, AI connection, usage limits, sample mode, and error states. It is an example of product ownership through delivery. I have not held a formal Product Owner title or managed a team backlog.",
  },
  {
    q: "How should I read the outcomes in your case studies?",
    a: "I separate what the designs show from what has been measured. The CCS+ time reduction is an estimate from pilot feedback, not a controlled benchmark. Axiom CI's queue counts are example screen data, not evidence of adoption or recovered revenue. Each study explains what I would measure next.",
  },
  {
    q: "How long does a project usually take?",
    a: "It depends on the work. A focused feature redesign may take two to four weeks; a larger product or platform redesign can take two to four months. I can adapt to your team's schedule.",
  },
  {
    q: "Do you require visa sponsorship?",
    a: "Yes. I currently hold an E-3 visa and need sponsorship for long-term employment. I can provide the information and documents needed to discuss the process.",
  },
  {
    q: "Are you available for contract or full-time roles?",
    a: "I am available for contract work through my current employer on a Corp-to-Corp basis. I am also looking for full-time W-2 roles that can sponsor my E-3 visa.",
  },
  {
    q: "How do you handle onboarding for remote roles?",
    a: "I have worked remotely with enterprise teams, including United Airlines and Quest Diagnostics. I am familiar with tools such as Jira, Confluence, and Slack and can adapt to the team's existing workflow.",
  },
];

export function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section aria-labelledby="faq-title" className="home-section-faq relative border-t border-[var(--border)] px-4 py-16 sm:px-6 sm:py-24 md:px-14 md:py-32">
      <div className="mx-auto max-w-[var(--max-w)]">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-start lg:gap-16 xl:gap-24">
          <div className="min-w-0 lg:self-stretch lg:border-r lg:border-[var(--border)] lg:pr-12">
            <Reveal className="lg:sticky lg:top-24">
              <p className="mb-5 flex items-center gap-3 text-[length:var(--type-size-caption)] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                <span className="h-px w-8 bg-[var(--accent)]" aria-hidden="true" />
                FAQ
              </p>
              <h2 id="faq-title" className="mb-6 text-[length:var(--type-size-section)] leading-[1.07] tracking-[-0.025em] text-[var(--black)]">
                Frequently Asked{" "}
                <em className="italic text-[var(--accent)]">Questions</em>
              </h2>
              <p className="max-w-md text-[length:var(--type-size-body-md)] leading-relaxed text-[var(--ink2)]">
                Here are a few answers about my work and the roles I&apos;m looking for. If you have another question, get in touch.
              </p>
              <a href="#contact" className="group mt-6 inline-flex min-h-11 items-center gap-2 text-[length:var(--type-size-body-md)] font-semibold text-[var(--accent)] transition-colors hover:text-[var(--accent-dark)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]">
                Get in touch
                <ArrowDown className="size-4 transition-transform motion-safe:group-hover:translate-y-0.5 motion-reduce:transition-none" aria-hidden="true" />
              </a>
            </Reveal>
          </div>

          <Reveal delay={1} className="min-w-0 border-t border-[var(--accent)]">
            {faqs.map((faq, i) => (
              <div key={faq.q} className="border-b border-[var(--border)] last:border-b-0">
                <button
                  type="button"
                  onClick={() => setOpenIndex(openIndex === i ? null : i)}
                  aria-expanded={openIndex === i}
                  aria-controls={`faq-answer-${i}`}
                  className="group flex w-full items-center gap-3 py-5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)] sm:gap-5 sm:py-6"
                >
                  <span aria-hidden="true" className="w-6 shrink-0 font-detail text-[length:var(--type-size-caption)] font-medium text-[var(--accent)]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className={`min-w-0 flex-1 text-[length:var(--type-size-body-md)] font-semibold leading-snug transition-colors group-hover:text-[var(--accent)] ${openIndex === i ? "text-[var(--accent)]" : "text-[var(--black)]"}`}>
                    {faq.q}
                  </span>
                  <span className={`flex size-9 shrink-0 items-center justify-center transition-colors duration-300 motion-reduce:transition-none ${
                    openIndex === i
                      ? "text-[var(--accent-dark)]"
                      : "text-[var(--accent)] group-hover:text-[var(--accent-dark)]"
                  }`}>
                    <Plus className={`size-4 transition-transform duration-300 motion-reduce:transition-none ${openIndex === i ? "rotate-45" : ""}`} aria-hidden="true" />
                  </span>
                </button>
                <div
                  id={`faq-answer-${i}`}
                  aria-hidden={openIndex !== i}
                  className={`grid transition-[grid-template-rows] duration-400 ease-[var(--ease-out-expo)] motion-reduce:transition-none ${
                    openIndex === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                  }`}
                >
                  <div className="min-h-0 overflow-hidden">
                    <p className="max-w-prose pb-6 pl-9 pr-2 text-[length:var(--type-size-body-sm)] leading-[1.8] text-[var(--ink2)] sm:pl-11 sm:pr-12">
                      {faq.a}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
