// Pins the on-device classifier and the ONNX runtime into dist/ so the page
// loads them from this origin. The graph is one file over the 25 MB source
// limit, so it is split into 20 MB parts under dist/models/chatgpt-detector/
// and worker.mjs reassembles them for Range requests.
//
// Source: Hello-SimpleAI/chatgpt-detector-roberta, quantized ONNX, public.
// https://huggingface.co/onnx-community/chatgpt-detector-roberta-ONNX

import { createHash } from "node:crypto";
import { mkdir, writeFile, readFile, access, readdir, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist", "models");
const MODEL_DIR = join(DIST, "roberta", "Hello-SimpleAI", "chatgpt-detector-roberta");
const ORT_DIR = join(DIST, "ort");
const PART = 20 * 1024 * 1024;
const GRAPH_SHA256 = "219d37a3d815a969e92664a9f2b2101cb754a1e1e0ce2ace81a0c3cdb149ff7c";

const MODEL_BASE =
  "https://huggingface.co/onnx-community/chatgpt-detector-roberta-ONNX/resolve/main";
const FILES = [
  { url: `${MODEL_BASE}/config.json`, name: "config.json" },
  { url: `${MODEL_BASE}/tokenizer.json`, name: "tokenizer.json" },
  { url: `${MODEL_BASE}/tokenizer_config.json`, name: "tokenizer_config.json" },
  { url: `${MODEL_BASE}/onnx/model_quantized.onnx`, name: "onnx/model_quantized.onnx", split: true },
  { url: `${MODEL_BASE}/generation_config.json`, name: "generation_config.json", optional: true },
];

// Match the onnxruntime-web this install of transformers.js loads. Only the
// plain SIMD build is shipped: it is under the 25 MB dist-file cap. The
// asyncify and jsep builds are larger than that cap and are not loaded.
const ORT_DIR_LOCAL = join(dirname(fileURLToPath(import.meta.url)), "..", "node_modules", "onnxruntime-web", "dist");
const ORT_FILES = [
  "ort-wasm-simd-threaded.wasm",
  "ort-wasm-simd-threaded.mjs",
];

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

const CACHE = join(ROOT, ".cache", "model-pin");

async function bytesFor(url, cachedName) {
  if (cachedName && (await exists(join(CACHE, cachedName)))) {
    const bytes = await readFile(join(CACHE, cachedName));
    console.log(`cache hit ${cachedName} (${bytes.length} bytes)`);
    return bytes;
  }
  const response = await fetch(url, { redirect: "follow" });
  if (!response.ok) throw new Error(`${url} -> ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

async function download(url, dest, cachedName, optional = false) {
  if (await exists(dest)) return;
  await mkdir(dirname(dest), { recursive: true });
  try {
    const bytes = await bytesFor(url, cachedName);
    await writeFile(dest, bytes);
    console.log(`pinned ${dest} (${bytes.length} bytes)`);
  } catch (error) {
    if (!optional) throw error;
    console.log(`skipped optional ${url}`);
  }
}

async function splitOnnx() {
  const source = join(MODEL_DIR, "onnx", "model_quantized.onnx");
  if (!(await exists(source))) throw new Error(`missing ${source}`);
  const bytes = await readFile(source);
  const digest = createHash("sha256").update(bytes).digest("hex");
  if (digest !== GRAPH_SHA256) {
    throw new Error(`graph hash ${digest} does not match the pinned file`);
  }
  const parts = [];
  for (let offset = 0, index = 1; offset < bytes.length; offset += PART, index += 1) {
    const slice = bytes.subarray(offset, Math.min(bytes.length, offset + PART));
    const name = `model_quantized.onnx.part${String(index).padStart(2, "0")}`;
    await writeFile(join(MODEL_DIR, "onnx", name), slice);
    parts.push({ name, bytes: slice.length, sha256: createHash("sha256").update(slice).digest("hex") });
  }
  const manifest = {
    file: "onnx/model_quantized.onnx",
    bytes: bytes.length,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    parts,
  };
  await writeFile(join(MODEL_DIR, "onnx", "manifest.json"), JSON.stringify(manifest, null, 2));
  console.log(`split onnx into ${parts.length} parts (${bytes.length} bytes)`);
}

async function main() {
  await mkdir(MODEL_DIR, { recursive: true });
  await mkdir(ORT_DIR, { recursive: true });
  for (const file of FILES) {
    const cached = file.name.endsWith(".onnx") ? "graph.onnx" : null;
    await download(file.url, join(MODEL_DIR, file.name), cached, Boolean(file.optional));
  }
  await splitOnnx();
  await trimOversizeArtifacts();
  for (const name of ORT_FILES) {
    const local = join(ORT_DIR_LOCAL, name);
    if (await exists(local)) {
      const bytes = await readFile(local);
      if (bytes.length > 25 * 1024 * 1024) {
        throw new Error(`${name} is ${bytes.length} bytes, over the 25 MB dist cap`);
      }
      await writeFile(join(ORT_DIR, name), bytes);
      console.log(`pinned local ${name} (${bytes.length} bytes)`);
      continue;
    }
    throw new Error(`missing local ONNX runtime file ${local}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

/**
 * Cloudflare refuses a static file over 25 MiB, and two build artifacts here
 * are far over it: the unsplit graph (the page joins the partNN files instead)
 * and the ort wasm copies Next copies out of node_modules (the page loads
 * /models/ort/ort-wasm-simd-threaded.wasm, the one this build pins). Neither
 * is ever requested, so both leave dist/ before the site is deployed.
 */
async function trimOversizeArtifacts() {
  await rm(join(MODEL_DIR, "onnx", "model_quantized.onnx"), { force: true });
  const media = join(process.cwd(), "dist", "_next", "static", "media");
  let names = [];
  try {
    names = await readdir(media);
  } catch {
    names = [];
  }
  let removed = 0;
  for (const name of names) {
    if (!/^ort-wasm-.*\.wasm$/.test(name)) continue;
    await rm(join(media, name), { force: true });
    removed += 1;
  }
  console.log(`trimmed the unsplit graph and ${removed} ort wasm copy (the page loads /models/ort/)`);
}
