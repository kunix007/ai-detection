// Copies the PDF reader's worker next to the other PDF engine assets, so the
// browser loads it from this origin with a plain URL (a bare package specifier
// in `new URL(..., import.meta.url)` is not resolvable in the client bundle).
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const packageRoot = join(root, "node_modules", "pdfjs-dist");
if (!existsSync(join(packageRoot, "package.json"))) process.exit(0);
const version = JSON.parse(readFileSync(join(packageRoot, "package.json"), "utf8")).version;
const source = join(packageRoot, "build", "pdf.worker.min.mjs");
if (!existsSync(source)) throw new Error("pdf.worker.min.mjs is missing from pdfjs-dist");
const target = join(root, "public", "pdfjs");
mkdirSync(target, { recursive: true });
copyFileSync(source, join(target, "pdf.worker.min.mjs"));
console.log(`PDF engine worker prepared from pdfjs-dist ${version}`);
