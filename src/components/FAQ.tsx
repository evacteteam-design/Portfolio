"use client";

import { useState } from "react";
import { ArrowDown, Plus } from "lucide-react";
import { Reveal } from "@/components/Reveal";

const faqs = [
  {
    q: "What services do you offer?",
    a: "I design the tools people use at work, from airline scheduling systems to invoice review software. I run research sessions, test prototypes with users, and build reusable components in React and TypeScript.",
  },
  {
    q: "How do you approach a new project?",
    a: "I ask someone to walk me through a real task. Where do they stop to look something up? What would happen if they made a mistake? I prototype the hardest part first, test it, and work through the edge cases with engineers.",
  },
  {
    q: "What kinds of roles are you looking for?",
    a: "I’m looking for a staff product designer, hands-on UX lead, or product owner role. I like staying close to the people using the product and working with engineers through delivery.",
  },
  {
    q: "What experience do you have with product ownership?",
    a: "I decided what to include in UX Architect, designed and built it, and set limits on how people could use the AI service. I haven’t held a formal product owner title or managed a team backlog.",
  },
  {
    q: "How should I read the outcomes in your case studies?",
    a: "Pilots told us they could evaluate trips faster in CCS+. We used that feedback to estimate the time saved. Axiom CI is a design proposal. Its sample invoices show how I’d handle a disputed charge, and the case study explains how I’d test it with reviewers.",
  },
  {
    q: "How long does a project usually take?",
    a: "I usually allow two to four weeks for a focused feature redesign and two to four months for a larger product or platform redesign. The timing depends on the scope and how quickly we can test with users.",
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
              <h2 id="faq-title" className="text-[length:var(--type-size-section)] leading-[1.07] tracking-[-0.025em] text-[var(--black)]">
                Frequently asked{" "}
                <em className="italic text-[var(--accent)]">questions.</em>
              </h2>
              <a href="#contact" className="group mt-4 inline-flex min-h-11 items-center gap-2 text-[length:var(--type-size-body-md)] font-semibold text-[var(--accent)] transition-colors hover:text-[var(--accent-dark)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]">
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
                    <p className="max-w-prose pb-6 pr-2 text-[length:var(--type-size-body-sm)] leading-[1.8] text-[var(--ink2)] sm:pr-12">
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
