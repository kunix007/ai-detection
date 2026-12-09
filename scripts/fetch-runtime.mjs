// Post-build step: puts the files the detector loads at run time under dist/runtime/.
//
// Everything here is pinned: the model revision and each file's sha256. The
// model is one 34 MB file, over Cloudflare's 25 MB limit for a single static
// asset, so it is written in parts the browser joins again. The ONNX runtime's
// wasm engine comes from the installed package, so the browser never fetches
// it from a CDN.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile, copyFile, stat, readdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const REPO = "onnx-community/e5-small-lora-ai-generated-detector-ONNX";
const REV = "02919a911bb647ceac84de99afb00ea2da8c2725";
const BASE = `https://huggingface.co/${REPO}/resolve/${REV}`;

const SMALL = {
  "config.json": "1658fe69dcf515a177409fc17bdc6cb0bbfc904d528d0a194d308d54e4cd8652",
  "tokenizer.json": "d241a60d5e8f04cc1b2b3e9ef7a4921b27bf526d9f6050ab90f9267a1f9e5c66",
  "tokenizer_config.json": "f3d4f87daa8290a5145f49a61c0623f29730e6aecd4583200d1ddc8e2c3aebe7",
  "special_tokens_map.json": "5d5b662e421ea9fac075174bb0688ee0d9431699900b90662acd44b2a350503a",
  "vocab.txt": "07eced375cec144d27c900241f3e339478dec958f92fddbc551f295c992038a3",
};

const MODEL = {
  remote: "onnx/model_int8.onnx",
  file: "model_int8.onnx",
  sha256: "95f08d9b291a859c1e533a910af417da965849faebe9509e919f014bcc8fd02f",
  bytes: 34157539,
};

const PART_BYTES = 6 * 1024 * 1024; // 6 MB a part: six parts, each under the 25 MB asset limit
const CACHE = path.join(".cache", "runtime-cache");

function sha256(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

async function download(url, expected, name) {
  await mkdir(CACHE, { recursive: true });
  const cached = path.join(CACHE, name);
  if (existsSync(cached)) {
    const buf = await readFile(cached);
    if (sha256(buf) === expected) return buf;
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  const buf = Buffer.from(await response.arrayBuffer());
  const got = sha256(buf);
  if (got !== expected) throw new Error(`${name}: sha256 ${got} is not the pinned ${expected}`);
  await writeFile(cached, buf);
  return buf;
}

function outDir() {
  for (const candidate of ["dist", "out"]) {
    if (existsSync(candidate)) return candidate;
  }
  return "dist";
}

const dist = outDir();
const detectorDir = path.join(dist, "runtime", "detector");
const partsDir = path.join(detectorDir, "parts");
const ortDir = path.join(dist, "runtime", "ort");
await mkdir(partsDir, { recursive: true });
await mkdir(ortDir, { recursive: true });

// The small files the tokenizer and the model config need, from the site's own origin.
for (const [name, sha] of Object.entries(SMALL)) {
  const buf = await download(`${BASE}/${name}`, sha, name);
  await writeFile(path.join(detectorDir, name), buf);
}

// The model, in parts.
const model = await download(`${BASE}/${MODEL.remote}`, MODEL.sha256, MODEL.file);
if (model.byteLength !== MODEL.bytes) throw new Error(`model is ${model.byteLength} bytes, expected ${MODEL.bytes}`);
const parts = [];
for (let offset = 0, index = 0; offset < model.byteLength; offset += PART_BYTES, index += 1) {
  const slice = model.subarray(offset, Math.min(offset + PART_BYTES, model.byteLength));
  const name = `${String(index).padStart(2, "0")}.bin`;
  await writeFile(path.join(partsDir, name), slice);
  parts.push({ path: `/runtime/detector/parts/${name}`, bytes: slice.byteLength });
}
await writeFile(
  path.join(detectorDir, "manifest.json"),
  JSON.stringify({ model: MODEL.file, sha256: MODEL.sha256, total: model.byteLength, parts }),
);

// The ONNX runtime's wasm engine, from the installed package (no CDN).
//
// This build of onnxruntime-web 1.31 asks for the `asyncify` wasm factory (the
// scripts it needs are bundled; the feature flags pick the asyncify variant),
// whose wasm binary is 27 MB — over the 25 MB asset limit, so it is written in
// parts as well and the page joins them before the runtime instantiates it.
const ortPkg = JSON.parse(await readFile(path.join("node_modules", "onnxruntime-web", "package.json"), "utf8"));
const ortDist = path.join("node_modules", "onnxruntime-web", "dist");
const ORT_MODULE = "ort-wasm-simd-threaded.asyncify.mjs";
const ORT_WASM = "ort-wasm-simd-threaded.asyncify.wasm";
await copyFile(path.join(ortDist, ORT_MODULE), path.join(ortDir, ORT_MODULE));

const ortPartsDir = path.join(ortDir, "parts");
await mkdir(ortPartsDir, { recursive: true });
const ortWasm = await readFile(path.join(ortDist, ORT_WASM));
const ortParts = [];
for (let offset = 0, index = 0; offset < ortWasm.byteLength; offset += PART_BYTES, index += 1) {
  const slice = ortWasm.subarray(offset, Math.min(offset + PART_BYTES, ortWasm.byteLength));
  const name = `${String(index).padStart(2, "0")}.bin`;
  await writeFile(path.join(ortPartsDir, name), slice);
  ortParts.push({ path: `/runtime/ort/parts/${name}`, bytes: slice.byteLength });
}
await writeFile(
  path.join(ortDir, "manifest.json"),
  JSON.stringify({ module: ORT_MODULE, wasm: ORT_WASM, total: ortWasm.byteLength, parts: ortParts }),
);
await writeFile(path.join(ortDir, "version.json"), JSON.stringify({ version: ortPkg.version }));

// The bundler also copies the ONNX runtime's wasm binary into the Next static
// folder. That copy is 26.9 MB, over Cloudflare's 25 MB limit for one asset, and
// the page never uses it: the wasm engine is served as parts under /runtime/ort/
// and handed to the runtime by the page's fetch hook. Drop the oversized copy.
const mediaDir = path.join(dist, "_next", "static", "media");
if (existsSync(mediaDir)) {
  for (const entry of await readdir(mediaDir)) {
    if (!/^ort-wasm.*\.wasm$/.test(entry)) continue;
    const file = path.join(mediaDir, entry);
    const size = (await stat(file)).size;
    if (size <= 25 * 1024 * 1024) continue;
    await rm(file);
    console.log(`runtime: removed unused ${entry} (${(size / 1048576).toFixed(1)} MB)`);
  }
}

const total = parts.reduce((sum, part) => sum + part.bytes, 0);
console.log(
  `runtime: detector model ${(total / 1048576).toFixed(1)} MB in ${parts.length} parts, ` +
    `onnxruntime ${ortPkg.version} wasm ${(ortWasm.byteLength / 1048576).toFixed(1)} MB in ${ortParts.length} parts`,
);
