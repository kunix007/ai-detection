#!/usr/bin/env node
// onnxruntime-web's WebAssembly binaries are runtime downloads, not site
// source. Transformers.js loads the matching, version-pinned files from
// jsDelivr (see lib/classifier.ts); Next/Turbopack also emits the package's
// binaries as unused static media, including files over the 25 MB deploy
// limit. Remove only those emitted duplicates after the export.
import { readdir, rm } from "node:fs/promises";
import { join } from "node:path";

const mediaDir = join("dist", "_next", "static", "media");
let entries = [];
try {
  entries = await readdir(mediaDir, { withFileTypes: true });
} catch {
  // Nothing to clean when no WASM asset was emitted.
}
const binaries = entries.filter((entry) => entry.isFile() && entry.name.endsWith(".wasm"));
await Promise.all(binaries.map((entry) => rm(join(mediaDir, entry.name))));
console.log(`externalize-onnx-wasm: removed ${binaries.length} unused bundled binaries; runtime uses pinned jsDelivr assets`);
