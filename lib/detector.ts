/**
 * On-device draft scoring. The classifier is a RoBERTa sequence model
 * (Hello-SimpleAI/chatgpt-detector-roberta, ONNX community build) loaded
 * through Transformers.js in the visitor's browser. Sentence scores come from
 * that model; the overall percentage is the length-weighted mean of them.
 * Nothing here is uploaded.
 */

export type Verdict = "machine" | "human" | "uncertain";

export type SentenceScore = {
  text: string;
  /** 0–100, share of the model's "machine" label. */
  score: number;
  verdict: Verdict;
  /** Short reason drawn from the score and the sentence's own shape. */
  reason: string;
};

export type DetectionResult = {
  overall: number;
  sentences: SentenceScore[];
  uncertain: true;
  model: string;
};

export const MODEL_ID = "onnx-community/chatgpt-detector-roberta-ONNX";
export const MODEL_LABEL = "Hello-SimpleAI/chatgpt-detector-roberta";

export const DEFAULT_THRESHOLD = 70;
export const MIN_THRESHOLD = 50;
export const MAX_THRESHOLD = 95;

const MACHINE_LABELS = new Set(["ChatGPT", "chatgpt", "LABEL_1", "fake", "ai", "machine"]);

export function splitSentences(text: string): string[] {
  const clean = text.replace(/\r\n/g, "\n").replace(/\u00a0/g, " ").trim();
  if (!clean) return [];
  const parts = clean.split(/(?<=[.!?])\s+(?=[A-Z“"'])|(?<=\n)\s*(?=\S)/);
  const out: string[] = [];
  for (const part of parts) {
    const piece = part.replace(/\s+/g, " ").trim();
    if (!piece) continue;
    if (piece.length > 480) {
      const clauses = piece.split(/(?<=[,;:])\s+/);
      let buf = "";
      for (const clause of clauses) {
        if ((buf + " " + clause).trim().length > 420 && buf) {
          out.push(buf.trim());
          buf = clause;
        } else {
          buf = (buf + " " + clause).trim();
        }
      }
      if (buf) out.push(buf.trim());
    } else {
      out.push(piece);
    }
  }
  return out.length ? out : [clean];
}

export function verdictFor(score: number, threshold: number): Verdict {
  if (score >= threshold) return "machine";
  if (score <= 100 - threshold) return "human";
  return "uncertain";
}

/** A plain-language reason. Never claims a measured accuracy. */
export function reasonFor(sentence: string, score: number, verdict: Verdict): string {
  const words = sentence.trim().split(/\s+/).filter(Boolean);
  const avg = words.length ? sentence.replace(/\s+/g, "").length / words.length : 0;
  const even = avg >= 4.2 && avg <= 6.4 && words.length >= 12;
  if (verdict === "machine") {
    return even
      ? "The model reads this as machine-like: even word length and a steady cadence, which is also how some non-native English reads."
      : "The model reads this sentence as closer to machine-written text than to the human writing it was trained against.";
  }
  if (verdict === "human") {
    return words.length < 8
      ? "Short and uneven, which the model reads as closer to human writing. One short line is a weak signal."
      : "The model reads this sentence as closer to human writing than to the machine text it was trained on.";
  }
  return "The two labels are close. Treat this line as uncertain, not as a finding.";
}

export function overallOf(sentences: SentenceScore[]): number {
  const weight = sentences.reduce((sum, s) => sum + Math.max(1, s.text.length), 0);
  const scored = sentences.reduce((sum, s) => sum + s.score * Math.max(1, s.text.length), 0);
  return Math.round(scored / Math.max(1, weight));
}

type RawLabel = { label: string; score: number };

function machineShare(row: RawLabel[] | RawLabel): number {
  const labels = Array.isArray(row) ? row : [row];
  let machine = 0;
  let human = 0;
  for (const item of labels) {
    const value = typeof item.score === "number" ? item.score : 0;
    if (MACHINE_LABELS.has(item.label)) machine = Math.max(machine, value);
    else human = Math.max(human, value);
  }
  if (machine === 0 && human === 0 && labels[0]) {
    machine = MACHINE_LABELS.has(labels[0].label) ? labels[0].score : 1 - labels[0].score;
  }
  const total = machine + human;
  const share = total > 0 ? machine / total : machine;
  return Math.max(0, Math.min(100, Math.round(share * 100)));
}

type ProgressFn = (stage: string, value: number, note: string) => void;

type Pipeline = (
  text: string,
  options: { top_k: number },
) => Promise<RawLabel[] | RawLabel[][]>;

let pipelinePromise: Promise<Pipeline> | null = null;

async function loadPipeline(onProgress?: ProgressFn): Promise<Pipeline> {
  if (!pipelinePromise) {
    onProgress?.("model", 4, "Downloading the scoring model (about 120 MB, once per device).");
    pipelinePromise = (async () => {
      const { pipeline, env } = await import("@huggingface/transformers");
      env.allowLocalModels = false;
      env.useBrowserCache = true;
      const pipe = await pipeline("text-classification", MODEL_ID, {
        dtype: "q8",
        progress_callback: (event: { status?: string; progress?: number; file?: string }) => {
          if (typeof event.progress === "number") {
            onProgress?.("model", Math.min(70, Math.round(event.progress * 0.7)), event.file ? `Loading ${event.file}` : "Loading the scoring model.");
          } else if (event.status) {
            onProgress?.("model", 8, event.status);
          }
        },
      });
      return pipe as unknown as Pipeline;
    })().catch((error) => {
      pipelinePromise = null;
      throw error;
    });
  }
  return pipelinePromise;
}

export async function scoreDraft(
  text: string,
  threshold: number,
  onProgress?: ProgressFn,
): Promise<DetectionResult> {
  const pieces = splitSentences(text);
  if (!pieces.length) {
    throw new Error("empty");
  }
  const pipe = await loadPipeline(onProgress);
  onProgress?.("split", 74, `Split into ${pieces.length} ${pieces.length === 1 ? "sentence" : "sentences"}.`);
  const sentences: SentenceScore[] = [];
  const chunk = 8;
  for (let i = 0; i < pieces.length; i += chunk) {
    const slice = pieces.slice(i, i + chunk);
    onProgress?.(
      "score",
      74 + Math.round(((i + slice.length) / pieces.length) * 24),
      `Scoring sentence ${Math.min(pieces.length, i + slice.length)} of ${pieces.length}.`,
    );
    const raw = await pipe(slice.length === 1 ? slice[0] : slice, { top_k: 2 });
    const rows: Array<RawLabel[] | RawLabel> = slice.length === 1 ? [raw as RawLabel[] | RawLabel] : (raw as RawLabel[][]);
    slice.forEach((sentence, index) => {
      const score = machineShare(rows[index] ?? []);
      const verdict = verdictFor(score, threshold);
      sentences.push({ text: sentence, score, verdict, reason: reasonFor(sentence, score, verdict) });
      if (sentences.length === 1) {
        onProgress?.("first", 78, "First sentence scored. The rest are still being read.");
      }
    });
  }
  onProgress?.("done", 100, "Scoring finished.");
  return {
    overall: overallOf(sentences),
    sentences,
    uncertain: true,
    model: MODEL_LABEL,
  };
}

/** Re-label an existing result when the visitor moves the threshold. No model call. */
export function relabel(result: DetectionResult, threshold: number): DetectionResult {
  const sentences = result.sentences.map((sentence) => {
    const verdict = verdictFor(sentence.score, threshold);
    return { ...sentence, verdict, reason: reasonFor(sentence.text, sentence.score, verdict) };
  });
  return { ...result, sentences };
}
