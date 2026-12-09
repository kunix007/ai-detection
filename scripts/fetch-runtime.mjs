// Post-build step: puts the files the detector loads at run time under dist/runtime/.
//
// Everything here is pinned: the model revision and each file's sha256. The
// model is one 34 MB file, over Cloudflare's 25 MB limit for a single static
// asset, so it is written in parts the browser joins again. The ONNX runtime's
// wasm engine comes from the installed package, so the browser never fetches
// it from a CDN.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile, copyFile, stat } from "node:fs/promises";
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
const ortPkg = JSON.parse(await readFile(path.join("node_modules", "onnxruntime-web", "package.json"), "utf8"));
const ortDist = path.join("node_modules", "onnxruntime-web", "dist");
for (const file of ["ort-wasm-simd-threaded.mjs", "ort-wasm-simd-threaded.wasm"]) {
  const source = path.join(ortDist, file);
  const info = await stat(source);
  if (info.size > 25 * 1024 * 1024) throw new Error(`${file} is over the 25 MB asset limit`);
  await copyFile(source, path.join(ortDir, file));
}
await writeFile(path.join(ortDir, "version.json"), JSON.stringify({ version: ortPkg.version }));

const total = parts.reduce((sum, part) => sum + part.bytes, 0);
console.log(`runtime: detector model ${(total / 1048576).toFixed(1)} MB in ${parts.length} parts, onnxruntime ${ortPkg.version}`);
