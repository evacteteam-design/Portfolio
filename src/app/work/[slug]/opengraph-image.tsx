import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { projects, tradeCenter } from "@/content/projects";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// A link preview should stay recognizable at thumbnail size, without sharing client records.
function Flight() {
  return (
    <svg width="470" height="490" viewBox="0 0 470 490">
      <circle cx="251" cy="232" r="187" fill="#0d426d" />
      <circle cx="251" cy="232" r="145" fill="#145786" />
      <path d="M30 411C281 448 279 231 138 261C-9 293 36 456 220 219"
        stroke="#87dafc" strokeWidth="5" strokeDasharray="11 12" fill="none" />
      <circle cx="30" cy="411" r="11" fill="#ffca87" />
      <path d="M289 122L207 87L226 73L326 84L368 43Q387 25 399 36Q411 48 392 68L349 111L357 211L340 229L308 148L264 185L265 220L251 231L236 199L202 183L215 169L250 170Z"
        fill="#effaff" />
    </svg>
  );
}

function Invoice() {
  return (
    <svg width="470" height="490" viewBox="0 0 470 490">
      <circle cx="244" cy="242" r="194" fill="#094351" />
      <circle cx="244" cy="242" r="153" fill="#125866" />
      <path d="M126 70H359V386L336 370L312 386L289 370L265 386L242 370L219 386L196 370L173 386L149 370L126 386Z"
        fill="#e3faf6" />
      <path d="M162 116H238M162 168H318M162 204H318M162 240H214M162 306H212" stroke="#3b878b" strokeWidth="12" />
      <path d="M349 327L430 410" stroke="#90e9dd" strokeWidth="29" strokeLinecap="round" />
      <circle cx="303" cy="279" r="83" fill="#09283b" stroke="#90e9dd" strokeWidth="13" />
      <path d="M274 279H332" stroke="#ffca87" strokeWidth="14" strokeLinecap="round" />
    </svg>
  );
}

export default async function StudyCover({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = projects.find(item => item.slug === slug);
  if (!project) notFound();
  const airline = project.slug === tradeCenter.slug;
  const accent = airline ? "#89d8ff" : "#93ebdb";
  return new ImageResponse(
    <div style={{
      display: "flex", alignItems: "center", width: "100%", height: "100%",
      background: airline ? "#002244" : "#061a2e", color: "#fff", padding: "0 30px 0 70px",
    }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 630, height: 495 }}>
        <div style={{ display: "flex", fontSize: 29, color: accent }}>Akhil Vanga  /  Product Design</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: airline ? 69 : 92, fontWeight: 700, letterSpacing: -3, margin: "0 0 8px" }}>
            {project.title}
          </div>
          <div style={{ fontSize: 29, color: accent, marginBottom: 18 }}>{project.client} · {project.year}</div>
          <div style={{ fontSize: 38, lineHeight: 1.25, color: "#d6e4f3" }}>{project.subtitle}</div>
        </div>
        <div style={{ display: "flex", fontSize: 24, color: "#bed2e7" }}>akhilvanga.com</div>
      </div>
      {airline ? <Flight /> : <Invoice />}
    </div>,
    size,
  );
}
