// The detector engine: one quantized text classifier, downloaded once into the
// visitor's browser and run there. Nothing the visitor pastes leaves the page.
//
// The model files sit under /runtime/detector/ (written at build time by
// scripts/fetch-runtime.mjs, pinned by sha256). transformers.js is told the
// model lives on its usual host; a scoped fetch hook answers those requests
// from this site's own files, so no request leaves the origin.

export type SentenceScore = { text: string; score: number };
export type CheckResult = { sentences: SentenceScore[]; overall: number; words: number };
export type Stage = "download" | "load" | "score";
export type Progress = { stage: Stage; value: number };

const MANIFEST_URL = "/runtime/detector/manifest.json";
const RUNTIME_DIR = "/runtime/detector/";
const ORT_MANIFEST_URL = "/runtime/ort/manifest.json";
const ORT_WASM_NAME = "ort-wasm-simd-threaded.asyncify.wasm";
const MODEL_HOST_PATH = "/detector/resolve/";

type Manifest = { total: number; parts: { path: string; bytes: number }[] };

let modelResponse: Response | null = null;
let ortWasmBlob: Blob | null = null;
let ortWasmLoading: Promise<void> | null = null;
let pipelinePromise: Promise<unknown> | null = null;
let loading: Promise<void> | null = null;
let shimInstalled = false;

const ABBREVIATIONS = new Set([
  "mr", "mrs", "ms", "dr", "prof", "sr", "jr", "st", "vs", "etc", "e.g", "i.e", "fig", "no", "approx",
  "dept", "est", "inc", "ltd", "co", "u.s", "u.k", "a.m", "p.m", "cf", "al",
]);

/** Split pasted text into the sentences the tool scores, one per line of the result. */
export function splitSentences(input: string): string[] {
  const normalised = String(input ?? "").replace(/\r\n?/g, "\n").replace(/[ \t]+/g, " ").trim();
  if (!normalised) return [];
  const out: string[] = [];
  for (const paragraph of normalised.split(/\n{2,}/)) {
    const trimmed = paragraph.trim();
    if (!trimmed) continue;
    const rough = trimmed.split(/(?<=[.!?…])["'”’)\]]*\s+/);
    let buffer = "";
    for (const piece of rough) {
      const next = buffer ? `${buffer} ${piece}` : piece;
      const lastWord = next.trim().split(/\s+/).pop()?.toLowerCase().replace(/[^a-z.]+/g, "") ?? "";
      const endsSentence = /[.!?…]["'”’)\]]*$/.test(next.trim());
      const isAbbreviation = ABBREVIATIONS.has(lastWord) || /^[a-z]\.$/.test(lastWord);
      if (!endsSentence || isAbbreviation) {
        buffer = next;
        continue;
      }
      if (next.trim().length > 1) out.push(next.trim());
      buffer = "";
    }
    if (buffer.trim().length > 1) out.push(buffer.trim());
  }
  return out;
}

export function countWords(text: string): number {
  const words = String(text ?? "").trim().split(/\s+/).filter(Boolean);
  return words.length;
}

function installFetchShim(): void {
  if (shimInstalled || typeof globalThis.fetch !== "function") return;
  shimInstalled = true;
  const original = globalThis.fetch.bind(globalThis);
  globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (url.includes(ORT_WASM_NAME)) {
      if (!ortWasmBlob) return Promise.resolve(new Response("", { status: 503 }));
      return Promise.resolve(
        new Response(ortWasmBlob, {
          status: 200,
          headers: {
            "content-type": "application/wasm",
            "content-length": String(ortWasmBlob.size),
          },
        }),
      );
    }
    const marker = url.indexOf(MODEL_HOST_PATH);
    if (marker === -1) return original(input as RequestInfo, init);
    const rest = url.slice(marker + MODEL_HOST_PATH.length).split("?")[0];
    const file = rest.replace(/^[^/]+\//, "");
    if (/\bmodel(_int8|_quantized)?\.onnx$/.test(file)) {
      if (!modelResponse) return Promise.resolve(new Response("", { status: 503 }));
      return Promise.resolve(modelResponse.clone());
    }
    return original(`${RUNTIME_DIR}${file}`, init);
  };
}

async function downloadModel(onProgress: (fraction: number) => void): Promise<void> {
  const response = await fetch(MANIFEST_URL, { cache: "no-store" });
  if (!response.ok) throw new Error(`manifest ${response.status}`);
  const manifest = (await response.json()) as Manifest;
  const chunks: Uint8Array[] = [];
  let received = 0;
  for (const part of manifest.parts) {
    const partResponse = await fetch(part.path, { cache: "force-cache" });
    if (!partResponse.ok) throw new Error(`part ${part.path} ${partResponse.status}`);
    const buffer = new Uint8Array(await partResponse.arrayBuffer());
    received += buffer.byteLength;
    chunks.push(buffer);
    onProgress(Math.min(1, received / manifest.total));
  }
  const bytes = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  modelResponse = new Response(new Blob([bytes], { type: "application/octet-stream" }), {
    status: 200,
    headers: { "content-type": "application/octet-stream", "content-length": String(bytes.byteLength) },
  });
}

async function loadOrtWasm(): Promise<void> {
  if (ortWasmBlob) return;
  if (ortWasmLoading) return ortWasmLoading;
  ortWasmLoading = (async () => {
    const response = await fetch(ORT_MANIFEST_URL, { cache: "no-store" });
    if (!response.ok) throw new Error(`ort manifest ${response.status}`);
    const manifest = (await response.json()) as Manifest;
    const chunks: Uint8Array[] = [];
    let received = 0;
    for (const part of manifest.parts) {
      const partResponse = await fetch(part.path, { cache: "force-cache" });
      if (!partResponse.ok) throw new Error(`ort part ${part.path} ${partResponse.status}`);
      const buffer = new Uint8Array(await partResponse.arrayBuffer());
      received += buffer.byteLength;
      chunks.push(buffer);
    }
    const bytes = new Uint8Array(received);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    ortWasmBlob = new Blob([bytes], { type: "application/wasm" });
  })();
  try {
    await ortWasmLoading;
  } catch (error) {
    ortWasmLoading = null;
    throw error;
  }
}

/** Load the classifier once per page; later calls reuse it. */
export async function loadModel(onProgress: (progress: Progress) => void): Promise<void> {
  if (pipelinePromise) return;
  if (loading) return loading;
  loading = (async () => {
    if (!modelResponse) {
      await downloadModel((fraction) => onProgress({ stage: "download", value: fraction * 0.86 }));
    }
    onProgress({ stage: "load", value: 0.9 });
    await loadOrtWasm();
    installFetchShim();
    const tf = (await import("@huggingface/transformers")) as unknown as {
      pipeline: (task: string, model: string, options?: Record<string, unknown>) => Promise<unknown>;
      env: Record<string, unknown> & {
        allowRemoteModels: boolean;
        allowLocalModels: boolean;
        useBrowserCache: boolean;
        backends: { onnx: { wasm: Record<string, unknown> } };
      };
    };
    tf.env.allowRemoteModels = true;
    tf.env.allowLocalModels = false;
    tf.env.useBrowserCache = false;
    tf.env.backends.onnx.wasm.wasmPaths = "/runtime/ort/";
    tf.env.backends.onnx.wasm.numThreads = 1;
    pipelinePromise = tf.pipeline("text-classification", "detector", { dtype: "int8", device: "wasm" });
    await pipelinePromise;
    onProgress({ stage: "load", value: 1 });
  })();
  try {
    await loading;
  } catch (error) {
    loading = null;
    pipelinePromise = null;
    modelResponse = null;
    throw error;
  }
}

function aiScore(output: unknown): number {
  const list = Array.isArray(output) ? output : [output];
  let best = 0;
  let found = false;
  for (const item of list as { label?: string; score?: number }[]) {
    const label = String(item?.label ?? "").toLowerCase();
    const score = Number(item?.score ?? 0);
    if (/1$/.test(label)) {
      return score;
    }
    if (/0$/.test(label)) {
      best = Math.max(best, 1 - score);
      found = true;
    }
  }
  return found ? best : 0;
}

/** Score every sentence of the text; overall is the length-weighted mean. */
export async function checkText(text: string, onProgress: (progress: Progress) => void): Promise<CheckResult> {
  const sentences = splitSentences(text);
  if (!sentences.length) throw new Error("empty");
  await loadModel(onProgress);
  const pipe = (await pipelinePromise) as (input: unknown, options?: Record<string, unknown>) => Promise<unknown>;
  const scored: SentenceScore[] = [];
  const batchSize = 8;
  for (let index = 0; index < sentences.length; index += batchSize) {
    const batch = sentences.slice(index, index + batchSize);
    const output = await pipe(batch, { top_k: null, truncation: true, max_length: 512 });
    const rows = Array.isArray(output) && Array.isArray((output as unknown[])[0]) ? (output as unknown[]) : [output];
    batch.forEach((sentence, position) => {
      const row = rows[position] ?? rows[0];
      scored.push({ text: sentence, score: Math.round(aiScore(row) * 1000) / 10 });
    });
    onProgress({ stage: "score", value: Math.min(1, (index + batch.length) / sentences.length) });
  }
  const words = countWords(text);
  let weighted = 0;
  let weight = 0;
  scored.forEach((sentence) => {
    const sentenceWords = Math.max(1, countWords(sentence.text));
    weighted += sentence.score * sentenceWords;
    weight += sentenceWords;
  });
  return {
    sentences: scored,
    overall: weight ? Math.round(weighted / weight) : 0,
    words,
  };
}
