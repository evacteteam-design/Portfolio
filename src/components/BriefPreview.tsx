import { ArrowRight, CalendarDays, Check, ChevronLeft, Heart, MapPin, PawPrint, Search, Star } from "lucide-react";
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

function Profile({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 48})`}>
      <circle cx="24" cy="24" r="23" fill={wash} stroke="none" />
      <circle cx="24" cy="19" r="8" fill="white" />
      <path d="M9 39c3-14 27-14 30 0" fill="white" />
    </g>
  );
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
        <Search x={13} y={24} width={14} height={14} />
        <path d="M35 31h53" opacity=".45" strokeWidth="3" />
        <path d="M103 28h12m-12 6h12M107 26v4m4 2v4" />
        <rect x="11" y="48" width="106" height="78" rx="6" fill={wash} stroke="none" />
        <g stroke="white" strokeWidth="5">
          <path d="M11 91l41-12 20 18 45-18M35 48l17 31-12 47M100 48 82 94l12 32M11 112l106-6" />
        </g>
        <MapPin x={55} y={61} width={25} height={25} color={blue} fill="white" />
        <g fill={blue} stroke="white"><circle cx="32" cy="94" r="5"/><circle cx="92" cy="101" r="5"/></g>
        {[136,175].map(y => (
          <g key={y} transform={`translate(12 ${y})`}>
            <Profile x={0} y={0} size={30} />
            <path d="M39 10h39" strokeWidth="3" />
            <path d="M39 20h52" opacity=".42" strokeWidth="3" />
            <Heart x={93} y={3} width={11} height={11} />
          </g>
        ))}
      </Phone>
      <Phone x={208} y={20}>
        <ChevronLeft x={10} y={22} width={16} height={16}/>
        <Heart x={100} y={23} width={14} height={14}/>
        <Profile x={35} y={32} size={58} />
        <path d="M37 100h54" strokeWidth="4" />
        {[0,1,2,3,4].map(i => <Star key={i} x={32 + 13 * i} y={110} width={11} height={11} fill="#ffda85" color="#c18321" />)}
        <path d="M16 139h94M16 149h86M16 159h55" opacity=".45" strokeWidth="3" />
        <rect x="13" y="178" width="102" height="28" rx="6" fill={blue} stroke="none" />
        <PawPrint x={55} y={183} width={18} height={18} color="white" />
      </Phone>
      <Phone x={390} y={55}>
        <ChevronLeft x={10} y={23} width={15} height={15} />
        <path d="M34 30h55" strokeWidth="3" />
        <CalendarDays x={14} y={53} width={16} height={16} />
        <path d="M39 61h37" strokeWidth="3" opacity=".6" />
        {Array.from({ length: 21 }, (_, i) => (
          <rect key={i} x={13 + i % 7 * 15} y={80 + Math.floor(i / 7) * 15}
            width="11" height="11" rx="3" fill={i === 10 ? blue : wash} stroke="none" />
        ))}
        <path d="M15 142h98M15 153h67" opacity=".45" strokeWidth="3" />
        <rect x="13" y="178" width="102" height="28" rx="6" fill={blue} stroke="none" />
        <Check x={55} y={183} width={18} height={18} color="white" strokeWidth={2.5}/>
      </Phone>
    </svg>
  );
}

export function BriefPreview({ onOpen, buttonRef }: {
  onOpen: () => void;
  buttonRef: React.Ref<HTMLButtonElement>;
}) {
  return (
    <div className={styles.preview}>
      <div className={styles.drawing}><SampleScreens /></div>
      <h2>Finding a dog walker</h2>
      <p>See how a last-minute booking request becomes a user journey and three connected screens.</p>
      <button ref={buttonRef} type="button" onClick={onOpen} className={styles.sampleLink}>
        Explore a sample brief <ArrowRight size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
