import { useEffect, useRef } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Maximize2,
  FileText,
} from "lucide-react";
import { decisionFor } from "@/lib/island/arrival/decisions";
import type { Visit, Choice } from "@/lib/island/arrival/journey";
import css from "./story.module.css";

// The two layouts share one set of trip facts. Only the path to Trip B changes.
function Trips({ inline }: { inline: boolean }) {
  return (
    <span className={css.mini}>
      <span>
        {inline && <ChevronDown size={13} />}Trip A<strong>Denver</strong>
      </span>
      <span>
        Return<strong>5:30 pm</strong>
      </span>
      <span>
        Layover<strong>2 hrs</strong>
      </span>
      {inline ? (
        <span className={css.detail}>
          <ChevronRight size={13} />
          Trip B<strong>Denver</strong>
        </span>
      ) : (
        <span className={css.detail}>
          <ArrowLeft size={13} />
          Back to trips
        </span>
      )}
    </span>
  );
}

// Both views use the same sample charges. A wider table exposes review status.
const charges = [
  { item: "Truck", amount: "$825", review: "Accepted" },
  { item: "Labour", amount: "$200", review: "Review" },
];

function Invoice({ split }: { split: boolean }) {
  return (
    <span className={css.invoice} data-split={split}>
      <span className={css.ledger}>
        <span className={css.ledgerTitle}>
          Charges
          {split ? (
            <Maximize2 size={12} />
          ) : (
            <span>
              <FileText size={12} /> PDF
            </span>
          )}
        </span>
        <span className={css.charge}>
          <span>Item</span>
          <span>Billed</span>
          {!split && <span>Status</span>}
        </span>
        {charges.map(({ item, amount, review }) => (
          <span className={css.charge} key={item}>
            <span>{item}</span>
            <strong>{amount}</strong>
            {!split && <span>{review}</span>}
          </span>
        ))}
      </span>
      {split && (
        <span className={css.bill}>
          <span className={css.ledgerTitle}>PDF</span>
          <span className={css.paper}>
            <span className="sr-only">Original bill</span>
            {charges.map(({ item, amount }) => (
              <span key={item}>
                <span className="sr-only">{item} </span>
                {amount}
              </span>
            ))}
          </span>
        </span>
      )}
    </span>
  );
}

type Props = { state: Visit; select: (v: Choice) => void; reveal: () => void; next: () => void };
export function Decision({ state, select, reveal, next }: Props) {
  const { shot, selected, revealed, free } = state;
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const box = panel.current;
    if (revealed && box && box.scrollHeight > box.clientHeight) {
      box.scrollTo({
        top: box.scrollHeight,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
    }
  }, [revealed, selected]);
  const { project, feedback } = decisionFor(state);
  return (
    <section ref={panel} className={css.panel} data-revealed={revealed} aria-labelledby="question">
      <a className={css.caseLink} href={"/work/" + project.slug} target="_blank" rel="noopener noreferrer">
        {project.project}
        <ArrowUpRight size={16} />
      </a>
      <h1 id="question">{project.question}</h1>
      <p>{project.context}</p>
      <div className={css.choiceGrid} role="group" aria-label={project.question}>
        {project.options.map((option, i) => {
          const chosen = selected === i;
          const mine = revealed && project.pick === i;
          const label = mine ? (chosen ? "You and Akhil" : "Akhil’s choice") : chosen ? "Your choice" : null;
          return (
            <button
              key={option}
              className={css.choice}
              aria-pressed={chosen}
              data-pick={mine}
              aria-labelledby={`layout-${i} pick-${i}`}
              aria-describedby={`example-${i}`}
              onClick={() => select(i as Choice)}
            >
              <span id={`layout-${i}`} className={css.choiceTitle}>
                {option}
              </span>
              <span id={`example-${i}`}>
                {shot === 1 ? <Trips inline={i === 1} /> : <Invoice split={i === 0} />}
              </span>
              <span id={`pick-${i}`} className={css.pick}>
                {label && (
                  <>
                    <Check size={14} strokeWidth={3} />
                    {label}
                  </>
                )}
              </span>
            </button>
          );
        })}
      </div>
      <div aria-live="polite" aria-atomic="true" className={css.response}>
        <div key={revealed ? (selected ?? "reveal") : "prompt"}>
          {revealed && <span className="sr-only">Akhil’s choice was {project.options[project.pick]}. </span>}
          <strong>{feedback.title}</strong>
          <p>{feedback.body}</p>
        </div>
      </div>
      <div className={css.row}>
        {revealed ? (
          <a className={css.read} href={"/work/" + project.slug} target="_blank" rel="noopener noreferrer">
            Case study <ArrowUpRight size={16} />
          </a>
        ) : (
          <button className={css.read} onClick={reveal}>
            See Akhil’s choice
          </button>
        )}
        <button className={revealed ? css.primary : css.read} onClick={next}>
          {free ? "Back to island" : revealed ? "Continue" : "Skip"} <ArrowRight size={18} />
        </button>
      </div>
    </section>
  );
}
