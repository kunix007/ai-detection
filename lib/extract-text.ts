/** Pull plain text from a visitor's PDF, DOCX or TXT file, in the browser. */

const MAX_BYTES = 8 * 1024 * 1024;

export class ExtractError extends Error {
  code: "too-large" | "empty" | "unsupported" | "unreadable";
  constructor(code: ExtractError["code"], message: string) {
    super(message);
    this.code = code;
  }
}

export async function extractFile(file: File): Promise<string> {
  if (file.size > MAX_BYTES) throw new ExtractError("too-large", "too-large");
  const name = file.name.toLowerCase();
  const type = file.type;
  if (name.endsWith(".txt") || type === "text/plain") {
    const text = await file.text();
    if (!text.trim()) throw new ExtractError("empty", "empty");
    return text;
  }
  if (name.endsWith(".docx") || type.includes("wordprocessingml")) {
    return extractDocx(await file.arrayBuffer());
  }
  if (name.endsWith(".pdf") || type === "application/pdf") {
    return extractPdf(await file.arrayBuffer());
  }
  throw new ExtractError("unsupported", "unsupported");
}

async function extractDocx(buffer: ArrayBuffer): Promise<string> {
  const { unzipSync, strFromU8 } = await import("fflate");
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(new Uint8Array(buffer));
  } catch {
    throw new ExtractError("unreadable", "unreadable");
  }
  const xml = files["word/document.xml"];
  if (!xml) throw new ExtractError("unreadable", "unreadable");
  const raw = strFromU8(xml);
  const text = raw
    .replace(/<w:p[ >]/g, "\n")
    .replace(/<w:tab\/>/g, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (text.length < 2) throw new ExtractError("empty", "empty");
  return text;
}

async function extractPdf(buffer: ArrayBuffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url,
    ).toString();
  }
  let doc;
  try {
    doc = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
  } catch {
    throw new ExtractError("unreadable", "unreadable");
  }
  const pages: string[] = [];
  const limit = Math.min(doc.numPages, 40);
  for (let i = 1; i <= limit; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const line = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    if (line) pages.push(line);
  }
  const text = pages.join("\n\n").trim();
  if (text.length < 2) throw new ExtractError("empty", "empty");
  return text;
}
