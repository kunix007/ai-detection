import { copyFileSync, existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// Serves pdf.js's worker from this site so lib/extract.ts's workerSrc
// ("/pdf.worker.min.mjs") keeps working on the deployed origin — never a CDN
// copy, which a workers.dev Referer can get refused. Runs in prebuild,
// beside the platform's copy-pdf-assets step.
const root = process.cwd();
const packageRoot = join(root, "node_modules", "pdfjs-dist");
const pkg = JSON.parse(readFileSync(join(packageRoot, "package.json"), "utf8"));
if (pkg.version !== "6.3.289") {
  throw new Error(`PDF engine version differs from the approved template: ${pkg.version}`);
}
const source = join(packageRoot, "build", "pdf.worker.min.mjs");
if (!existsSync(source)) {
  throw new Error("pdfjs-dist build worker missing (build/pdf.worker.min.mjs)");
}
copyFileSync(source, join(root, "public", "pdf.worker.min.mjs"));
const mb = (statSync(source).size / 1048576).toFixed(1);
console.log(`PDF worker copied to public/pdf.worker.min.mjs (${mb} MB)`);
