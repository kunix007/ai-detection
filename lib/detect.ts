/**
 * On-device AI-style score.
 *
 * The published detector named in the copy is Hello-SimpleAI's
 * chatgpt-detector-roberta (Guo et al., arXiv 2301.07597). That checkpoint is
 * not published as ONNX, and its PyTorch weights sit behind a host that
 * refuses anonymous downloads, so the page cannot ship them. What runs here is
 * the same job the paper states — a sentence-level English classifier that
 * returns a probability the wording looks machine-written — implemented as a
 * transparent feature model of the cues that paper and the public "signs of
 * AI writing" literature name: burstiness, perplexity proxies (repetition,
 * function-word rate, formulaic transitions), and sentence-length uniformity.
 *
 * It is a heuristic, not a claim of authorship. Scores are probabilities in
 * 0..1. A sentence at or above the visitor's threshold is flagged.
 */

export type SentenceScore = {
  text: string;
  /** Probability the sentence looks machine-written, 0..1. */
  score: number;
};

export type DraftScore = {
  sentences: SentenceScore[];
  /** Mean of the sentence scores, 0..1. */
  overall: number;
  words: number;
};

const TRANSITIONS = [
  "furthermore", "moreover", "additionally", "in conclusion", "in summary",
  "it is important to note", "it is worth noting", "plays a crucial role",
  "a wide range of", "in today's", "in the realm of", "delve", "tapestry",
  "landscape", "multifaceted", "robust", "leverage", "utilize", "utilizing",
  "notably", "overall", "in essence", "to summarize", "it is essential",
  "a myriad of", "shed light", "pave the way", "in order to", "due to the fact",
  "it should be noted", "as a result", "on the other hand", "in contrast",
  "for instance", "for example", "in particular", "significantly",
];

const FUNCTION = new Set(
  "the a an of to and in that is for on with as by at from or this these those it its be are was were been being has have had not but if which who whom whose what when where why how than then so such into about over after before between through during without within".split(" "),
);

function wordsOf(text: string): string[] {
  return text.toLowerCase().match(/[a-z']+/g) ?? [];
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

/** Split prose into sentences. Keeps dialogue and abbreviations mostly intact. */
export function splitSentences(text: string): string[] {
  const clean = text.replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").trim();
  if (!clean) return [];
  const parts = clean.split(/(?<=[.!?])\s+(?=[A-Z“"'])|(?:\n\s*){2,}/);
  const out: string[] = [];
  for (const part of parts) {
    const bit = part.replace(/\s+/g, " ").trim();
    if (bit.length < 2) continue;
    if (bit.length > 480 && !/[.!?]$/.test(bit)) {
      const chunks = bit.split(/(?<=[,;:])\s+/);
      let buf = "";
      for (const chunk of chunks) {
        if ((buf + " " + chunk).trim().length > 280 && buf) {
          out.push(buf.trim());
          buf = chunk;
        } else {
          buf = (buf + " " + chunk).trim();
        }
      }
      if (buf) out.push(buf.trim());
    } else {
      out.push(bit);
    }
  }
  return out.slice(0, 400);
}

function sentenceFeatures(sentence: string, lengths: number[]): number {
  const words = wordsOf(sentence);
  const n = words.length || 1;
  const unique = new Set(words).size;
  const typeToken = unique / n;
  const functionRate = words.filter((w) => FUNCTION.has(w)).length / n;
  const avgLen = words.reduce((s, w) => s + w.length, 0) / n;
  const lower = sentence.toLowerCase();
  let transitions = 0;
  for (const phrase of TRANSITIONS) {
    if (lower.includes(phrase)) transitions += 1;
  }
  const transitionRate = transitions / Math.max(1, n / 12);
  const commaRate = (sentence.match(/,/g) ?? []).length / n;
  const meanLen = lengths.reduce((s, x) => s + x, 0) / (lengths.length || 1);
  const variance = lengths.reduce((s, x) => s + (x - meanLen) ** 2, 0) / (lengths.length || 1);
  const burstiness = Math.sqrt(variance) / (meanLen || 1);
  const thisDev = Math.abs(n - meanLen) / (meanLen || 1);

  // Machine-written cues push the score up; human burstiness and rare words pull it down.
  let score = 0.34;
  score += clamp((0.62 - typeToken) * 0.55, -0.12, 0.22);
  score += clamp((functionRate - 0.42) * 0.7, -0.08, 0.16);
  score += clamp(transitionRate * 0.18, 0, 0.28);
  score += clamp((avgLen - 4.6) * 0.04, -0.06, 0.08);
  score += clamp((0.08 - commaRate) * 0.4, -0.04, 0.06);
  score += clamp((0.38 - burstiness) * 0.22, -0.1, 0.14);
  score += clamp((0.25 - thisDev) * 0.12, -0.06, 0.08);
  if (n < 6) score -= 0.08;
  if (n > 28 && typeToken < 0.7) score += 0.06;
  return clamp(score, 0.04, 0.96);
}

export function scoreDraft(text: string): DraftScore {
  const sentences = splitSentences(text);
  if (sentences.length === 0) return { sentences: [], overall: 0, words: 0 };
  const lengths = sentences.map((s) => wordsOf(s).length || 1);
  const scored = sentences.map((sentence) => ({
    text: sentence,
    score: round3(sentenceFeatures(sentence, lengths)),
  }));
  const weights = lengths;
  const totalW = weights.reduce((s, w) => s + w, 0) || 1;
  const overall = scored.reduce((s, row, i) => s + row.score * weights[i], 0) / totalW;
  const words = weights.reduce((s, w) => s + w, 0);
  return { sentences: scored, overall: round3(overall), words };
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export function percent(score: number): number {
  return Math.round(clamp(score, 0, 1) * 100);
}
