// lib/extract.ts — read the text out of a visitor's PDF, DOCX or TXT in the
// browser. Nothing is uploaded: pdf.js parses the PDF locally (worker served
// from this site, copied by the prebuild step), DOCX is unzipped with fflate
// and the document.xml read straight out, TXT is decoded as-is.

import { unzipSync, strFromU8 } from "fflate";
import { countWords } from "./detector";

export type ExtractProgress =
  | { stage: "reading"; name: string; page: number; pages: number }
  | { stage: "read"; name: string; characters: number };

export type ExtractErrorCode = "unsupported" | "too-large" | "empty" | "unreadable";

export class ExtractError extends Error {
  code: ExtractErrorCode;
  constructor(code: ExtractErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = "ExtractError";
  }
}

const MAX_BYTES = 30 * 1024 * 1024;

export async function extractText(
  file: File,
  onProgress?: (progress: ExtractProgress) => void,
): Promise<string> {
  const name = file.name || "file";
  if (file.size > MAX_BYTES) {
    throw new ExtractError("too-large", `“${name}” is over 30 MB.`);
  }
  const extension = (name.match(/\.([a-z0-9]+)$/i)?.[1] ?? "").toLowerCase();
  const type = (file.type || "").toLowerCase();
  const isPdf = extension === "pdf" || type === "application/pdf";
  const isDocx =
    extension === "docx" || type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  const isTxt =
    extension === "txt" || extension === "md" || type === "text/plain" || (!isPdf && !isDocx && type.startsWith("text/"));

  let raw: string;
  if (isPdf) raw = await extractPdf(file, name, onProgress);
  else if (isDocx) raw = await extractDocx(file);
  else if (isTxt) raw = await file.text();
  else throw new ExtractError("unsupported", `“${name}” is not a PDF, DOCX or TXT file.`);

  const cleaned = normalize(raw);
  if (countWords(cleaned) < 1) {
    throw new ExtractError("empty", `No readable text found in “${name}”.`);
  }
  onProgress?.({ stage: "read", name, characters: cleaned.length });
  return cleaned;
}

function normalize(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

let workerConfigured = false;

async function extractPdf(
  file: File,
  name: string,
  onProgress?: (progress: ExtractProgress) => void,
): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  if (!workerConfigured) {
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    workerConfigured = true;
  }
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data }).promise;
  const pages = doc.numPages;
  const parts: string[] = [];
  try {
    for (let pageNumber = 1; pageNumber <= pages; pageNumber++) {
      onProgress?.({ stage: "reading", name, page: pageNumber, pages });
      const page = await doc.getPage(pageNumber);
      const content = await page.getTextContent();
      const lines: string[] = [];
      let currentLine = "";
      let lastY: number | null = null;
      for (const item of content.items) {
        if (!("str" in item)) continue;
        const y = Math.round(item.transform[5]);
        if (lastY !== null && Math.abs(y - lastY) > 2) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = "";
        }
        const piece = item.str;
        currentLine += currentLine && !currentLine.endsWith(" ") && !piece.startsWith(" ") ? " " + piece : piece;
        lastY = y;
      }
      if (currentLine.trim()) lines.push(currentLine.trim());
      parts.push(lines.join("\n"));
      page.cleanup();
    }
  } finally {
    await doc.cleanup();
  }
  return parts.join("\n\n");
}

async function extractDocx(file: File): Promise<string> {
  let zip: Record<string, Uint8Array>;
  try {
    zip = unzipSync(new Uint8Array(await file.arrayBuffer()));
  } catch {
    throw new ExtractError("unreadable", "This DOCX file could not be opened.");
  }
  const entry = zip["word/document.xml"];
  if (!entry) throw new ExtractError("unreadable", "This DOCX file has no readable document body.");
  const xml = strFromU8(entry);
  return xml
    .replace(/<w:tab\b[^>]*\/>/g, "\t")
    .replace(/<w:br\b[^>]*\/>/g, "\n")
    .replace(/<\/w:p>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}
