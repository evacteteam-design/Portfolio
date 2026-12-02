"use client";

import { useState } from "react";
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
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="py-16 sm:py-24 md:py-32 px-4 sm:px-6 md:px-14 relative overflow-hidden" style={{ background: 'linear-gradient(160deg, #E3F0FC 0%, #F0F7FD 40%, #EAF2FB 100%)' }}>
      <div className="max-w-[var(--max-w)] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 sm:gap-16">
          {/* Left intro */}
          <div className="lg:col-span-2">
            <Reveal>
              <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[var(--accent)] mb-4">
                FAQ
              </p>
              <h2 className="font-[family-name:var(--font-instrument-serif)] text-[clamp(2rem,3.8vw,3.375rem)] leading-[1.07] tracking-[-0.025em] text-[var(--black)] mb-6">
                Frequently Asked{" "}
                <em className="italic text-[var(--accent-light)]">Questions</em>
              </h2>
              <p className="text-[15px] text-[var(--ink2)] leading-relaxed">
                Here are a few answers about my work and the roles I&apos;m looking for. If you have another question, get in touch.
              </p>
            </Reveal>
          </div>

          {/* Accordion */}
          <div className="lg:col-span-3">
            <div className="space-y-0">
              {faqs.map((faq, i) => (
                <Reveal key={i} delay={Math.min(i + 1, 5)}>
                  <div className="border-b border-[var(--border)]">
                    <button
                      onClick={() => setOpenIndex(openIndex === i ? null : i)}
                      aria-expanded={openIndex === i}
                      aria-controls={`faq-answer-${i}`}
                      className="w-full flex items-center justify-between py-6 text-left group"
                    >
                      <div className="flex items-start gap-3 sm:gap-5">
                        <span className="text-[13px] font-semibold text-[var(--ink3)] mt-0.5 shrink-0 w-5 sm:w-6">
                          {i + 1}.
                        </span>
                        <span className="text-[14px] sm:text-[15px] font-semibold text-[var(--black)] group-hover:text-[var(--accent)] transition-colors leading-snug">
                          {faq.q}
                        </span>
                      </div>
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 20 20"
                        fill="none"
                        className={`shrink-0 ml-4 text-[var(--ink3)] transition-transform duration-300 ${
                          openIndex === i ? "rotate-45" : ""
                        }`}
                      >
                        <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                    </button>
                    <div
                      id={`faq-answer-${i}`}
                      aria-hidden={openIndex !== i}
                      className={`grid transition-[grid-template-rows] duration-400 ease-[var(--ease-out-expo)] ${
                        openIndex === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                      }`}
                    >
                      <div className="min-h-0 overflow-hidden">
                        <p className="pb-6 text-[13px] sm:text-[14px] text-[var(--ink2)] leading-[1.8] pl-8 sm:pl-11 pr-2 sm:pr-4">
                          {faq.a}
                        </p>
                      </div>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
