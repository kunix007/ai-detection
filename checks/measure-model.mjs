// Measures what the deployed site actually serves for the detector: the seven
// graph parts joined must hash to the pinned graph, and the tokenizer files must
// be the ones the detector reads.
import { createHash } from "node:crypto";

const PINNED = "219d37a3d815a969e92664a9f2b2101cb754a1e1e0ce2ace81a0c3cdb149ff7c";
const BASE = (process.env.SHIPSITE_URL || "http://localhost:4173").replace(/\/+$/, "");
const ROOT = `${BASE}/models/roberta/Hello-SimpleAI/chatgpt-detector-roberta`;
const lines = [];
let bad = 0;

function measure(name, ok, value, unit, detail) {
  lines.push(`MEASURE ${JSON.stringify({ name, ok, value, unit, detail })}`);
  if (!ok) bad += 1;
}

const chunks = [];
let missing = "";
for (let index = 1; index <= 7; index += 1) {
  const url = `${ROOT}/onnx/model_quantized.onnx.part${String(index).padStart(2, "0")}`;
  const response = await fetch(url);
  if (!response.ok) {
    missing = `${response.status} ${url}`;
    break;
  }
  chunks.push(Buffer.from(await response.arrayBuffer()));
}
if (missing) {
  measure("pinned graph served", false, 0, "bytes", missing);
} else {
  const graph = Buffer.concat(chunks);
  const hash = createHash("sha256").update(graph).digest("hex");
  measure("pinned graph served", hash === PINNED && graph.length > 100 * 1024 * 1024, Math.round(graph.length / 1024 / 1024), "MB", `sha256 ${hash.slice(0, 12)}… ${hash === PINNED ? "matches" : "MISMATCH"}`);
}

for (const file of ["config.json", "tokenizer.json", "tokenizer_config.json"]) {
  const response = await fetch(`${ROOT}/${file}`);
  const body = response.ok ? await response.text() : "";
  const ok = response.ok && body.length > 40;
  measure(`served ${file}`, ok, body.length, "bytes", `${response.status} ${file}`);
}
for (const file of ["ort-wasm-simd-threaded.wasm", "ort-wasm-simd-threaded.mjs"]) {
  const response = await fetch(`${BASE}/models/ort/${file}`);
  const body = response.ok ? await response.arrayBuffer() : new ArrayBuffer(0);
  measure(`served ${file}`, response.ok && body.byteLength > 1000, body.byteLength, "bytes", `${response.status} ${file}`);
}

console.log(lines.join("\n"));
process.exit(bad ? 1 : 0);
