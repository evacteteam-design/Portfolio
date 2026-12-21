import pdfMake from "pdfmake/build/pdfmake.js";
import fonts from "pdfmake/build/vfs_fonts.js";
import type { Content, TDocumentDefinitions } from "pdfmake/interfaces";
import { planSections } from "./brief-presentation";
import type { UXArchitectureResponse } from "@/types/ux-architect";

// Loaded only when someone downloads a PDF. Text stays selectable and on-device.
export function planPDF(data: UXArchitectureResponse): Promise<Blob> {
  const ink = "#102d47";
  const blue = "#0865a5";
  const content: Content[] = [
    { text: data.projectTitle, fontSize: 25, bold: true, color: ink },
    { text: data.valueProposition, fontSize: 13, margin: [0, 6, 0, 4] },
    { text: data.platform + "   /   " + data.researchNote, color: "#506b84", fontSize: 10 },
  ];
  for (const section of planSections(data)) {
    section.entries.forEach(({ heading, lines }, index) => {
      const stack: Content[] = [];
      if (!index) stack.push({ text: section.title, fontSize: 16, bold: true, color: blue, margin: [0, 16, 0, 0] });
      stack.push({ text: heading, bold: true, fontSize: 11, color: ink, margin: [0, 8, 0, 3] });
      if (lines.length === 1) stack.push({ text: lines[0] });
      else stack.push({ ul: lines.map(text => ({ text, margin: [0, 0, 0, 3] })) });
      content.push({ stack, unbreakable: true });
    });
  }
  const doc: TDocumentDefinitions = {
    info: { title: data.projectTitle, subject: "Product plan" },
    pageSize: "A4",
    pageMargins: [44, 56, 44, 48],
    defaultStyle: { fontSize: 10.5, lineHeight: 1.22, color: "#324b61" },
    header: { text: "Product Planner   /   Working draft", margin: [44, 24, 44, 0], color: blue, fontSize: 10 },
    footer: (page, total) => ({ text: page + " / " + total, alignment: "right", margin: [44, 8, 44, 0], fontSize: 10 }),
    content,
  };
  return new Promise(resolve => pdfMake.createPdf(doc, undefined, undefined, fonts).getBlob(resolve));
}
