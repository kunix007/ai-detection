/** Pull plain text out of a TXT, DOCX or PDF the visitor picked. The file never leaves the tab. */

export type ExtractedText =
  | { ok: true; text: string }
  | { ok: false; reason: "unsupported" | "empty" | "failed" };

export async function extractText(file: File): Promise<ExtractedText> {
  const name = file.name.toLowerCase();
  const type = file.type;
  try {
    let text = "";
    if (type === "text/plain" || name.endsWith(".txt") || name.endsWith(".md") || type.startsWith("text/")) {
      text = (await file.text()).replace(/\u0000/g, "").trim();
    } else if (name.endsWith(".docx") || type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
      text = await extractDocx(await file.arrayBuffer());
    } else if (name.endsWith(".pdf") || type === "application/pdf") {
      text = await extractPdf(await file.arrayBuffer());
    } else {
      return { ok: false, reason: "unsupported" };
    }
    if (!text.trim()) return { ok: false, reason: "empty" };
    return { ok: true, text };
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : "";
    if (message === "unsupported") return { ok: false, reason: "unsupported" };
    if (message === "empty-file") return { ok: false, reason: "empty" };
    return { ok: false, reason: "failed" };
  }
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

/** The reader is bundled with the site, so no other host is asked for it at run time. */
async function extractPdf(buffer: ArrayBuffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
  const doc = await pdfjs.getDocument({
    data: new Uint8Array(buffer),
    cMapUrl: "/pdfjs/cmaps/",
    cMapPacked: true,
    standardFontDataUrl: "/pdfjs/standard_fonts/",
    wasmUrl: "/pdfjs/wasm/",
  }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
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
