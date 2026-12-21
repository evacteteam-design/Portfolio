// Extract text on this device. No file bytes, links or filenames go to the model.
const textFiles = ["txt", "md", "csv", "tsv", "json", "jsonl", "vtt", "srt", "log"];
const office = ["docx", "pptx", "xlsx"];
export const planAccept = [...textFiles, ...office, "pdf"].map(ext => "." + ext).join(",");
const MiB = 1024 * 1024;

export function isBulkPaste(text: string) {
  return text.length > 1500 || /(?:\r?\n[^\n]*){6}/.test(text);
}

class MaterialError extends Error {}

async function pdfText(file: File) {
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = pdf.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    disableFontFace: true, useWasm: false, useSystemFonts: false,
  });
  try {
    const document = await task.promise;
    const pages: string[] = [];
    let total = 0;
    for (let i = 1; i <= document.numPages; i++) {
      const page = await document.getPage(i);
      const content = await page.getTextContent();
      const value = content.items.map(item =>
        "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "").join("").trim();
      page.cleanup();
      total += value.length;
      if (total > 8 * MiB) throw new MaterialError("Split this PDF into smaller files to read it here.");
      if (value) pages.push(value);
    }
    return pages.join("\n\n");
  } finally {
    await task.destroy();
  }
}

function elements(parent: Document | Element, name: string) {
  return Array.from(parent.getElementsByTagNameNS("*", name));
}

function parseXml(bytes: Uint8Array) {
  const source = new TextDecoder().decode(bytes);
  if (/<!DOCTYPE|<!ENTITY/i.test(source)) throw new Error();
  const doc = new DOMParser().parseFromString(source, "application/xml");
  if (doc.querySelector("parsererror")) throw new Error();
  return doc;
}

async function officeText(file: File, ext: string) {
  const { unzipSync } = await import("fflate");
  const include = ext === "docx" ? /^word\/document\.xml$/ :
    ext === "pptx" ? /^ppt\/slides\/slide\d+\.xml$/ : /^xl\/(sharedStrings|worksheets\/sheet\d+)\.xml$/;
  let size = 0;
  const files = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter(entry) {
      if (!include.test(entry.name)) return false;
      size += entry.originalSize;
      if (size > 16 * MiB) throw new MaterialError("Split this document into smaller files or paste a section.");
      return true;
    },
  });
  const parts = Object.keys(files).sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  const shared = files["xl/sharedStrings.xml"];
  const strings = shared ? elements(parseXml(shared), "si").map(item => item.textContent) : [];
  return parts.filter(name => name !== "xl/sharedStrings.xml").map(name => {
    const doc = parseXml(files[name]);
    if (ext !== "xlsx") {
      return elements(doc, "p").map(p => elements(p, "t").map(t => t.textContent).join("")).join("\n");
    }
    return elements(doc, "row").map(row => elements(row, "c").map(cell => {
      const value = elements(cell, "v")[0]?.textContent ?? "";
      const type = cell.getAttribute("t");
      if (type === "s") return strings[Number(value)] ?? "";
      if (type === "inlineStr") return elements(cell, "t").map(t => t.textContent).join("");
      return value;
    }).join("\t")).join("\n");
  }).join("\n\n");
}

export async function readPlanMaterial(file: File): Promise<string> {
  const ext = file.name.toLowerCase().split(".").pop() ?? "";
  if (file.size > 20 * MiB) throw new MaterialError("This file exceeds 20 MB. Split it or paste the relevant text.");
  try {
    let text: string;
    if (ext === "pdf") text = await pdfText(file);
    else if (office.includes(ext)) text = await officeText(file, ext);
    else if (textFiles.includes(ext)) text = await file.text();
    else throw new MaterialError("Choose a PDF, Word, Excel, PowerPoint, text or transcript file.");
    if (!text.trim() || text.includes("\0")) {
      throw new MaterialError("No readable text found. For scans, paste the transcript or use a searchable PDF.");
    }
    return text;
  } catch (cause) {
    if (cause instanceof MaterialError) throw cause;
    throw new MaterialError("Couldn’t read this file. Try an unlocked copy or paste the text.");
  }
}
