// On-device draft check. The classifier is Hello-SimpleAI/chatgpt-detector-roberta
// (quantized ONNX, public), pinned under /models/roberta/ by scripts/pin-detector-model.mjs.
// The graph is split into 20 MB parts; this module joins them, checks the hash,
// and answers transformers.js from those bytes. Nothing is uploaded.

export type Verdict = "machine" | "human" | "uncertain";

export type ScoredSentence = {
  text: string;
  score: number;
  verdict: Verdict;
};

export type DraftResult = {
  overall: number;
  sentences: ScoredSentence[];
  threshold: number;
};

export type ProgressEvent = {
  stage: "load" | "split" | "score" | "overall";
  fraction: number;
  detail: string;
};

const MODEL_ID = "Hello-SimpleAI/chatgpt-detector-roberta";
const MODEL_ROOT = "/models/roberta";
const GRAPH_SHA256 = "219d37a3d815a969e92664a9f2b2101cb754a1e1e0ce2ace81a0c3cdb149ff7c";
const PART_COUNT = 7;
const PART_BYTES = 20 * 1024 * 1024;
const BAND = 8;

const ABBREVIATIONS = new Set([
  "mr", "mrs", "ms", "dr", "prof", "sr", "jr", "st", "ave", "etc", "vs", "fig", "no",
  "e.g", "i.e", "u.s", "u.k", "a.m", "p.m",
]);

export function splitSentences(text: string): string[] {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return [];
  const parts = cleaned.split(/(?<=[.!?])\s+(?=[A-Z“"'])/);
  const sentences: string[] = [];
  for (const part of parts) {
    const word = part.replace(/[.!?]+$/, "").split(" ").pop()?.toLowerCase() ?? "";
    const previous = sentences[sentences.length - 1];
    if (previous && ABBREVIATIONS.has(word.replace(/\.$/, "")) && part.length < 40) {
      sentences[sentences.length - 1] = `${previous} ${part}`;
    } else {
      sentences.push(part);
    }
  }
  return sentences.filter((sentence) => sentence.trim().length > 0);
}

export function verdictFor(score: number, threshold: number): Verdict {
  if (score >= threshold + BAND) return "machine";
  if (score <= threshold - BAND) return "human";
  return "uncertain";
}

type FetchFn = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

// Captured before patchFetch replaces globalThis.fetch, so our own model reads
// never re-enter the interceptor.
const nativeFetch: FetchFn = globalThis.fetch.bind(globalThis) as FetchFn;

function asBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", asBuffer(bytes));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

let graphBytes: Uint8Array | null = null;
let jsonCache: Map<string, string> | null = null;

// Failure causes, so the sheet can say why a run failed and offer Retry:
// "model-load" — a model file could not be fetched (network failure, 404,
// timeout or abort while loading); "model-run" — loading finished but
// scoring itself (or anything else unexpected) failed. "model" is never
// thrown any more.
const PART_TIMEOUT_MS = 90_000;
const RETRY_PAUSE_MS = 400;

// One automatic retry per fetch on a network failure, then a typed
// "model-load" throw. Retry-safe by construction: jsonCache only ever
// records whole files, and graphBytes is only assigned after the joined
// graph verifies, so a throw leaves no partial state behind and a retry
// re-fetches from scratch.
async function fetchRetry(url: string, signal?: AbortSignal): Promise<Response> {
  for (let attempt = 0; ; attempt += 1) {
    if (signal?.aborted) throw new Error("model-load");
    const timeout = new AbortController();
    const timer = setTimeout(() => timeout.abort(), PART_TIMEOUT_MS);
    const relay = () => timeout.abort();
    signal?.addEventListener("abort", relay, { once: true });
    try {
      return await nativeFetch(url, { signal: timeout.signal });
    } catch {
      if (signal?.aborted || attempt >= 1) throw new Error("model-load");
      await new Promise((pause) => setTimeout(pause, RETRY_PAUSE_MS));
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", relay);
    }
  }
}

async function loadJson(name: string, signal?: AbortSignal): Promise<string> {
  if (!jsonCache) jsonCache = new Map();
  const cached = jsonCache.get(name);
  if (cached) return cached;
  const response = await fetchRetry(`${MODEL_ROOT}/${MODEL_ID}/${name}`, signal);
  if (!response.ok) throw new Error("model-load");
  const text = await response.text();
  jsonCache.set(name, text);
  return text;
}

async function loadGraph(signal?: AbortSignal, onFraction?: (fraction: number) => void): Promise<Uint8Array> {
  if (graphBytes) return graphBytes;
  const parts: Uint8Array[] = [];
  let total = 0;
  for (let index = 0; index < PART_COUNT; index += 1) {
    const name = `model_quantized.onnx.part${String(index + 1).padStart(2, "0")}`;
    const response = await fetchRetry(`${MODEL_ROOT}/${MODEL_ID}/onnx/${name}`, signal);
    if (!response.ok) throw new Error("model-load");
    const buffer = new Uint8Array(await response.arrayBuffer());
    parts.push(buffer);
    total += buffer.byteLength;
    onFraction?.(index / PART_COUNT);
  }
  const joined = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    joined.set(part, offset);
    offset += part.byteLength;
  }
  const digest = await sha256Hex(joined);
  if (digest !== GRAPH_SHA256) throw new Error("model-run");
  graphBytes = joined;
  return joined;
}

function localResponse(url: string, graph: Uint8Array, original: typeof fetch, init?: RequestInit): Promise<Response> | Response {
  const path = (url.split("?")[0] ?? url);
  if (path.endsWith("/onnx/model_quantized.onnx") || path.endsWith("/onnx/model.onnx")) {
    return new Response(asBuffer(graph), {
      status: 200,
      headers: { "content-type": "application/octet-stream", "content-length": String(graph.byteLength) },
    });
  }
  const marker = `/${MODEL_ID}/`;
  const at = path.indexOf(marker);
  if (at >= 0 && !path.includes("/onnx/")) {
    const name = path.slice(at + marker.length).replace(/^resolve\/[^/]+\//, "");
    return loadJson(name).then(
      (text) => new Response(text, { status: 200, headers: { "content-type": "application/json" } }),
      () => new Response("missing", { status: 404 }),
    );
  }
  if (path.includes("huggingface.co") || path.includes("hf.co")) {
    return new Response("remote models are off", { status: 404 });
  }
  return original(url, init);
}

function patchFetch(graph: Uint8Array, envFetch: FetchFn): FetchFn {
  const original: FetchFn = nativeFetch;
  const wrapped: FetchFn = (input, init) => {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.href
          : input.url;
    return Promise.resolve(localResponse(url, graph, original, init));
  };
  if (!(globalThis as { __draftFetchPatched?: boolean }).__draftFetchPatched) {
    (globalThis as { __draftFetchPatched?: boolean }).__draftFetchPatched = true;
    globalThis.fetch = wrapped as typeof globalThis.fetch;
  }
  return wrapped;
}

type Classifier = (text: string, options?: { top_k?: number }) => Promise<Array<{ label: string; score: number }>>;

let classifierPromise: Promise<Classifier> | null = null;

async function classifier(signal?: AbortSignal, onFraction?: (fraction: number) => void): Promise<Classifier> {
  if (!classifierPromise) {
    classifierPromise = (async () => {
      const graph = await loadGraph(signal, onFraction);
      const { env, pipeline } = await import("@huggingface/transformers");
      // Every model read goes through this origin. The remote path is pointed at
      // our own /models tree and the fetch patch answers it from local bytes, so
      // nothing is ever fetched from Hugging Face.
      env.allowLocalModels = false;
      env.allowRemoteModels = true;
      env.remoteHost = `${globalThis.location?.origin ?? ""}${MODEL_ROOT}`;
      env.remotePathTemplate = "{model}/";
      env.localModelPath = `${MODEL_ROOT}/`;
      env.fetch = patchFetch(
    graph,
    (env.fetch as FetchFn | undefined) ?? globalThis.fetch.bind(globalThis),
  ) as typeof env.fetch;
      const wasm = env.backends.onnx.wasm;
      if (wasm) {
        const origin = globalThis.location?.origin ?? "";
        wasm.wasmPaths = {
          mjs: `${origin}/models/ort/ort-wasm-simd-threaded.mjs`,
          wasm: `${origin}/models/ort/ort-wasm-simd-threaded.wasm`,
        };
        wasm.proxy = false;
        wasm.numThreads = 1;
      }
      const loaded = await pipeline("text-classification", MODEL_ID, {
        dtype: "q8",
        model_file_name: "model",
      });
      return loaded as unknown as Classifier;
    })().catch((error) => {
      classifierPromise = null;
      throw error;
    });
  }
  return classifierPromise;
}

// One automatic retry around the flaky stages of a run — the classifier load
// (pipeline(...) can fail once while the ORT wasm backend settles) and a
// single sentence's inference. Abort and input errors are never retried;
// classifier() is retry-safe by construction: it resets classifierPromise on
// a throw, and graphBytes/jsonCache only hold verified whole files.
async function withRetry<T>(run: () => Promise<T>, signal?: AbortSignal): Promise<T> {
  try {
    return await run();
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (signal?.aborted || message === "aborted" || message === "empty") throw error;
    await new Promise((pause) => setTimeout(pause, RETRY_PAUSE_MS));
    if (signal?.aborted) throw error;
    return await run();
  }
}

function machinePercent(rows: Array<{ label: string; score: number }>): number {
  const machine = rows.find((row) => /fake|chatgpt|ai|machine|label_1|^1$/i.test(row.label));
  const human = rows.find((row) => /real|human|label_0|^0$/i.test(row.label));
  if (machine && human) {
    const machineScore = machine.label.toLowerCase().includes("real") ? 1 - machine.score : machine.score;
    return Math.round(machineScore * 100);
  }
  const top = rows[0];
  if (!top) return 50;
  const looksHuman = /real|human|label_0|^0$/i.test(top.label);
  return Math.round((looksHuman ? 1 - top.score : top.score) * 100);
}

export async function checkDraft(
  text: string,
  threshold: number,
  onProgress?: (event: ProgressEvent) => void,
  signal?: AbortSignal,
): Promise<DraftResult> {
  const trimmed = text.trim();
  if (!trimmed) throw new Error("empty");
  onProgress?.({ stage: "load", fraction: 0.02, detail: "load" });
  const scoreText = await withRetry(() =>
    classifier(signal, (fraction) => {
      onProgress?.({ stage: "load", fraction: 0.05 + fraction * 0.55, detail: "load" });
    }), signal);
  if (signal?.aborted) throw new Error("aborted");
  onProgress?.({ stage: "split", fraction: 0.64, detail: "split" });
  const sentences = splitSentences(trimmed);
  const units = sentences.length > 0 ? sentences : [trimmed];
  const scored: ScoredSentence[] = [];
  for (let index = 0; index < units.length; index += 1) {
    if (signal?.aborted) throw new Error("aborted");
    const rows = await withRetry(
      () => scoreText(units[index].slice(0, 1200), { top_k: 2 }),
      signal,
    );
    const score = machinePercent(Array.isArray(rows) ? rows : [rows]);
    scored.push({ text: units[index], score, verdict: verdictFor(score, threshold) });
    onProgress?.({
      stage: "score",
      fraction: 0.66 + ((index + 1) / units.length) * 0.28,
      detail: "score",
    });
  }
  const overall = Math.round(scored.reduce((sum, sentence) => sum + sentence.score, 0) / scored.length);
  onProgress?.({ stage: "overall", fraction: 1, detail: "overall" });
  return { overall, sentences: scored, threshold };
}

export const detectorConstants = { MODEL_ROOT, GRAPH_SHA256, PART_COUNT, PART_BYTES };
