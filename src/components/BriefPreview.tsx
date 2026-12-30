import { ArrowRight, Check, ChevronRight, Package, MessageSquareText } from "lucide-react";
import styles from "./ux-brief.module.css";

const ink = "#155c96";
const blue = "#137ac6";
const wash = "#e0f1fc";

function Phone({ x, y, children }: { x: number; y: number; children: React.ReactNode }) {
  return (
    <g data-phone="" transform={`translate(${x} ${y})`}>
      <rect width="128" height="232" rx="18" fill="white" stroke={ink} strokeWidth="2" />
      <path d="M51 10h26M47 222h34" strokeWidth="3" />
      {children}
    </g>
  );
}

function Caption({ x = 14, y, children, size = 10, color = ink }: {
  x?: number; y: number; size?: number; children: string; color?: string;
}) {
  return <text x={x} y={y} stroke="none" fill={color} fontSize={size} fontWeight={600}>{children}</text>;
}

function Action({ children }: { children: string }) {
  return <>
    <rect x="13" y="178" width="102" height="28" rx="6" fill={blue} stroke="none" />
    <Caption x={24} y={196} color="white">{children}</Caption>
    <ChevronRight x={96} y={185} width={14} height={14} color="white" />
  </>;
}

// A small wireflow for the same three screens visitors can inspect in the sample.
export function SampleScreens() {
  return (
    <svg viewBox="0 0 544 310" fill="none" stroke={ink} strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={styles.screens}>
      <g stroke={blue} opacity=".35" strokeWidth="1" strokeDasharray="4 5">
        <path d="M6 55H538M6 287H538M208 4V306M336 4V306M26 24V306M518 24V306" />
      </g>
      <g stroke={blue} strokeWidth="2">
        <path d="M162 163h36l-6-6m6 6-6 6M346 163h36l-6-6m6 6-6 6" />
      </g>
      <Phone x={26} y={55}>
        <Caption y={38} size={13}>My returns</Caption>
        {[0, 1, 2].map(i => <g key={i} transform={`translate(13 ${49 + i * 41})`}>
          <rect width="102" height="35" rx="6" fill={i === 0 ? wash : "white"} stroke={i === 0 ? blue : "#cfe3f1"} />
          <Package x={6} y={8} width={18} height={18} />
          <Caption x={30} y={15} size={9}>{["Overdue", "On time", "No estimate"][i]}</Caption>
          <path d="M31 24h35" opacity=".32" strokeWidth="3" />
          <ChevronRight x={83} y={11} width={13} height={13} />
        </g>)}
        <Action>Check refund</Action>
      </Phone>
      <Phone x={208} y={23}>
        <Caption y={38} size={13}>Your refund</Caption>
        <rect x="13" y="50" width="102" height="33" rx="5" fill={wash} stroke="none" />
        <Caption y={72} x={21} size={15}>$84.00</Caption>
        <path d="M22 102v56" stroke="#91bedb" />
        {["Accepted", "Sent to bank", "Unconfirmed"].map((label, i) => (
          <g key={label} transform={`translate(22 ${102 + i * 28})`}>
            <circle r="7" fill={i === 2 ? "white" : "#128079"} stroke={i === 2 ? "#91bedb" : "none"} />
            {i < 2 && <Check x={-5} y={-5} width={10} height={10} stroke="white" strokeWidth={3} />}
            <Caption x={14} y={3}>{label}</Caption>
          </g>
        ))}
        <Action>Report a delay</Action>
      </Phone>
      <Phone x={390} y={55}>
        <Caption y={38} size={13}>Report a delay</Caption>
        <rect x="13" y="51" width="102" height="36" rx="5" fill={wash} stroke="none" />
        <MessageSquareText x={20} y={61} width={16} height={16} />
        <Caption x={42} y={66} size={9}>Refund sent</Caption>
        <path d="M43 76h43" opacity=".4" strokeWidth="3" />
        <Caption y={106}>Add a note</Caption>
        <rect x="13" y="116" width="102" height="50" rx="5" stroke="#a4c8de" />
        <path d="M21 127h73m-73 10h55m-55 10h32" opacity=".33" strokeWidth="3" />
        <Action>Send to support</Action>
      </Phone>
    </svg>
  );
}

export function BriefPreview({ onOpen }: { onOpen: React.MouseEventHandler<HTMLButtonElement> }) {
  return (
    <div className={styles.preview}>
      <div className={styles.drawing}><SampleScreens /></div>
      <h2>Does a refund need a tracker?</h2>
      <p>Customers keep calling about late refunds. Try the sample with and without bank updates to see when a clearer email would help more than a new screen.</p>
      <button type="button" onClick={onOpen} className={styles.sampleLink}>
        Compare refund options <ArrowRight size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
