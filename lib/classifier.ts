// lib/classifier.ts
// On-device AI text classifier: the quantized RoBERTa the plan names
// (onnx-community/chatgpt-detector-roberta-ONNX, q8), run through
// @huggingface/transformers in the visitor's own tab. WebGPU when the browser
// has it, WASM otherwise — the visitor never picks. The ~120 MB weights are
// fetched once and cached by the browser; nothing is uploaded.
//
// The model snapshot and the WASM build are pinned. huggingface.co answers a
// model download whose Referer is a *.workers.dev page with a 404 and no CORS
// header (measured 2026-12-11); worker.mjs therefore sends no Referer off a
// workers.dev origin. jsDelivr answers that same Referer with CORS, so the
// WASM path stays a direct, version-pinned URL.

export type LoadProgress = {
  stage: "download" | "ready";
  /** bytes fetched so far; null until the first progress event names a file */
  loaded: number | null;
  total: number | null;
  file: string | null;
};

export type Backend = "webgpu" | "wasm";

export type Classifier = {
  backend: Backend;
  /** true when the weights came from the browser cache (no download) */
  cached: boolean;
  downloadMs: number;
  bytesTotal: number;
  /** sha256 of the pinned q8 weights, so a measurement can name the file */
  modelSha256: string;
  /** AI likelihood (0..1) for each chunk, in order */
  scoreChunks: (chunks: string[]) => Promise<number[]>;
};

const MODEL_ID = "onnx-community/chatgpt-detector-roberta-ONNX";
/** The snapshot whose q8 file is exactly the 125,855,419-byte weights the plan measured. */
const MODEL_REVISION = "5e322d03f252be8c091b9d39189cd22269c95192";
/** sha256 of onnx/model_quantized.onnx at MODEL_REVISION, measured 2026-12-11. */
const MODEL_SHA256 = "219d37a3d815a969e92664a9f2b2101cb754a1e1e0ce2ace81a0c3cdb149ff7c";
/** measured q8 weights, from the plan's model section */
const MODEL_BYTES = 125_855_419;
/**
 * The exact onnxruntime-web build @huggingface/transformers 4.3.2 ships.
 * A directory path lets the runtime pick the threaded, asyncify or jspi
 * binary for this browser; pinning the version stops a later library bump
 * from fetching a WASM the page never tested.
 */
const WASM_BASE = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.0-dev.20260914-8d85527a0/dist/";

let loading: Promise<Classifier> | null = null;

export function classifierIsLoading(): boolean {
  return loading !== null;
}

/** Start (or join) the model load. Progress is reported from the first call;
 * a caller that joins an in-flight load keeps whatever progress state it has. */
export function loadClassifier(onProgress?: (progress: LoadProgress) => void): Promise<Classifier> {
  if (!loading) loading = start(onProgress);
  return loading;
}

async function start(onProgress?: (progress: LoadProgress) => void): Promise<Classifier> {
  const started = performance.now();
  let sawDownload = false;
  let totalBytes = 0;

  const progress_callback = (event: {
    status?: string;
    file?: string;
    loaded?: number;
    total?: number;
    progress?: number;
  }) => {
    if (!onProgress) return;
    if (event.status === "progress" || event.status === "download") {
      sawDownload = true;
      if (typeof event.total === "number") totalBytes = Math.max(totalBytes, event.total);
      onProgress({
        stage: "download",
        loaded: typeof event.loaded === "number" ? event.loaded : null,
        total: typeof event.total === "number" ? event.total : null,
        file: event.file ?? null,
      });
    } else if (event.status === "ready" || event.status === "done") {
      onProgress({ stage: "ready", loaded: totalBytes || null, total: totalBytes || null, file: null });
    }
  };

  const transformers = await import("@huggingface/transformers");
  transformers.env.allowLocalModels = false;
  // Keep the large runtime binaries off the site bundle. The page never
  // hosts them; the visitor fetches this pinned build from jsDelivr, which
  // answers a workers.dev Referer with CORS (measured 2026-12-11).
  const wasmBackend = transformers.env.backends.onnx.wasm;
  if (wasmBackend) {
    wasmBackend.wasmPaths = WASM_BASE;
  }

  const hasWebGPU =
    typeof navigator !== "undefined" &&
    "gpu" in navigator &&
    (await (navigator as Navigator & { gpu?: { requestAdapter: () => Promise<unknown> } }).gpu
      ?.requestAdapter()
      .then((adapter) => adapter !== null)
      .catch(() => false));

  const make = (device: Backend) =>
    transformers.pipeline("text-classification", MODEL_ID, {
      dtype: "q8",
      revision: MODEL_REVISION,
      device,
      progress_callback,
    });

  let backend: Backend = "wasm";
  let pipe: Awaited<ReturnType<typeof make>>;
  if (hasWebGPU) {
    try {
      pipe = await make("webgpu");
      backend = "webgpu";
    } catch {
      pipe = await make("wasm");
    }
  } else {
    pipe = await make("wasm");
  }

  const scoreChunks = async (chunks: string[]): Promise<number[]> => {
    const scores: number[] = [];
    for (const chunk of chunks) {
      const output = await pipe(chunk.slice(0, 6000), { top_k: 2 });
      const rows = Array.isArray(output) ? output : [output];
      const flat = rows.flat() as { label: string; score: number }[];
      const ai = flat.find((row) => /fake|ai|chatgpt|generated/i.test(row.label));
      const real = flat.find((row) => /real|human/i.test(row.label));
      const score = ai ? ai.score : real ? 1 - real.score : flat[0]?.score ?? 0.5;
      scores.push(Math.min(1, Math.max(0, score)));
    }
    return scores;
  };

  return {
    backend,
    cached: !sawDownload,
    downloadMs: Math.round(performance.now() - started),
    bytesTotal: totalBytes || MODEL_BYTES,
    modelSha256: MODEL_SHA256,
    scoreChunks,
  };
}
