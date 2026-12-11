/** Pull plain text out of a TXT, DOCX or PDF the visitor picked. The file never leaves the tab. */

const PDF_JS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs";
const PDF_WORKER = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";

export async function extractText(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  const type = file.type;
  if (type === "text/plain" || name.endsWith(".txt") || name.endsWith(".md") || type.startsWith("text/")) {
    return (await file.text()).replace(/\u0000/g, "").trim();
  }
  if (name.endsWith(".docx") || type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    return extractDocx(await file.arrayBuffer());
  }
  if (name.endsWith(".pdf") || type === "application/pdf") {
    return extractPdf(await file.arrayBuffer());
  }
  throw new Error("unsupported");
}

function decodeXml(value: string): string {
  return value
    .replace(/<w:tab\/>/g, "\t")
    .replace(/<w:br\/>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

async function extractDocx(buffer: ArrayBuffer): Promise<string> {
  const { unzipSync } = await import("fflate");
  const files = unzipSync(new Uint8Array(buffer));
  const doc = files["word/document.xml"];
  if (!doc) throw new Error("empty-file");
  const xml = new TextDecoder().decode(doc);
  const paragraphs = xml.split(/<w:p[ >]/).slice(1).map((block) => {
    const texts = [...block.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => decodeXml(m[1]));
    return texts.join("");
  });
  return paragraphs.map((p) => p.trim()).filter(Boolean).join("\n").trim();
}

async function extractPdf(buffer: ArrayBuffer): Promise<string> {
  const pdfjs = await import(/* webpackIgnore: true */ PDF_JS);
  if (pdfjs.GlobalWorkerOptions) pdfjs.GlobalWorkerOptions.workerSrc = PDF_WORKER;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
  const pages: string[] = [];
  const limit = Math.min(doc.numPages, 40);
  for (let i = 1; i <= limit; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    let line = "";
    const lines: string[] = [];
    for (const item of content.items as Array<{ str?: string; hasEOL?: boolean }>) {
      line += item.str ?? "";
      if (item.hasEOL) {
        lines.push(line);
        line = "";
      } else {
        line += " ";
      }
    }
    if (line.trim()) lines.push(line);
    pages.push(lines.join("\n"));
  }
  return pages.join("\n\n").replace(/[ \t]+\n/g, "\n").trim();
}
