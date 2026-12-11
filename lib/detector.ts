// lib/detector.ts
// The statistical half of AI Detection: sentence splitting, the stock-phrase
// and rhythm signals that explain a flag, and the calibration that blends
// them with the on-device classifier's probability. Pure functions over plain
// strings — no DOM, no imports — so the browser and a measurement script run
// the exact same code.

export type SentenceSpan = { text: string; words: number };

export type SentenceVerdict = {
  text: string;
  words: number;
  /** calibrated 0..1 statistical score for this sentence */
  statScore: number;
  reasons: string[];
};

export type MarkerReport = { label: string; count: number };

export type StatsReport = {
  sentences: SentenceVerdict[];
  words: number;
  characters: number;
  /** stdev/mean of sentence lengths; null when there are too few sentences */
  burstiness: number | null;
  /** calibrated 0..1 score for the passage as a whole, from rhythm + markers */
  docStatScore: number;
  markers: MarkerReport[];
};

export type ChunkGroup = {
  text: string;
  words: number;
  sentenceIndexes: number[];
};

export type CombinedSentence = {
  text: string;
  scorePct: number;
  flagged: boolean;
  reasons: string[];
};

export type CombinedResult = {
  overallPct: number;
  band: "low" | "mixed" | "high";
  words: number;
  characters: number;
  sentences: CombinedSentence[];
};

/** A sentence at or above this is highlighted as flagged. */
export const FLAG_THRESHOLD = 0.6;

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

export function countWords(text: string): number {
  const matches = text.match(/[A-Za-z0-9'’-]+/g);
  return matches ? matches.length : 0;
}

const ABBREVIATIONS =
  /(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|Mt|vs|etc|e\.g|i\.e|cf|approx|Fig|No|Vol|U\.S|U\.K|a\.m|p\.m|Ph\.D)\.$/i;

/** Split prose into sentence spans. Paragraph line breaks become spaces so a
 * PDF's ragged lines do not shatter sentences; punctuation does the splitting. */
export function splitSentences(text: string): SentenceSpan[] {
  const flat = text
    .replace(/([A-Za-z])-\n([a-z])/g, "$1$2")
    .replace(/\r\n?/g, "\n")
    .replace(/\n+/g, " ");
  const spans: SentenceSpan[] = [];
  let start = 0;
  for (let i = 0; i < flat.length; i++) {
    const ch = flat[i];
    if (ch !== "." && ch !== "!" && ch !== "?") continue;
    if (ch === ".") {
      const prev = flat[i - 1] ?? "";
      const next = flat[i + 1] ?? "";
      if (/\d/.test(prev) && /\d/.test(next)) continue; // 1.5 — decimal
      if (ABBREVIATIONS.test(flat.slice(Math.max(0, i - 8), i + 1))) continue;
      if (next && !/[\s"'’”)\]}]/.test(next)) continue; // a URL or dotted name
    }
    const raw = flat.slice(start, i + 1);
    const trimmed = raw.trim();
    if (trimmed.length > 0) spans.push({ text: raw, words: countWords(trimmed) });
    start = i + 1;
  }
  const tail = flat.slice(start);
  if (tail.trim().length > 0) spans.push({ text: tail, words: countWords(tail) });
  // A fragment under three words is a broken address or an ellipsis line, not
  // a sentence — fold it into its neighbour so the margin reads cleanly.
  const merged: SentenceSpan[] = [];
  for (const span of spans) {
    const previous = merged[merged.length - 1];
    if (span.words < 3 && previous) {
      previous.text = previous.text.replace(/\s+$/, "") + " " + span.text.replace(/^\s+/, "");
      previous.words += span.words;
    } else if (span.words < 3 && merged.length === 0) {
      merged.push(span);
    } else {
      merged.push(span);
    }
  }
  return merged;
}

type Marker = { label: string; reason: string; weight: number; pattern: RegExp };

// Phrasings that measured research and our own calibration associate with
// model writing. Weight = how strongly one hit alone signals; the sentence's
// score divides the weight by its length so short sentences are not inflated.
const MARKERS: Marker[] = [
  { label: "stock-hedge", reason: "stock hedge (“it is important to note”)", weight: 2, pattern: /it(?:'s| is) (?:important|worth|crucial|essential) (?:to note|noting|to remember|to highlight)/i },
  { label: "todays-world", reason: "“in today's …” opener", weight: 3, pattern: /in today'?s (?:fast-paced|digital|modern|ever-evolving|ever-changing|interconnected|business|world)/i },
  { label: "delve", reason: "“delve into”", weight: 2, pattern: /\bdelv(?:e|es|ing|ed)\b/i },
  { label: "crucial-role", reason: "“plays a vital/crucial role”", weight: 2, pattern: /plays? a (?:crucial|vital|pivotal|significant|key) (?:role|part)/i },
  { label: "realm-of", reason: "“in the realm/landscape of”", weight: 2, pattern: /in the (?:realm|landscape|world|tapestry) of/i },
  { label: "testament", reason: "“a testament to”", weight: 2, pattern: /a testament to/i },
  { label: "navigate-complex", reason: "“navigate the complexities”", weight: 2, pattern: /navigat\w* the (?:complexities|challenges|landscape|nuances|intricacies|world)/i },
  { label: "shed-light", reason: "“shed light on”", weight: 1, pattern: /shed (?:some )?light on/i },
  { label: "pave-way", reason: "“pave the way”", weight: 1, pattern: /paves? the way/i },
  { label: "at-its-core", reason: "“at its core”", weight: 1, pattern: /at its core/i },
  { label: "serves-as", reason: "“serves/stands/acts as a”", weight: 1, pattern: /(?:serves?|stands?|acts?) as (?:a|an|the)/i },
  { label: "not-only", reason: "“not only … but also” frame", weight: 2, pattern: /not (?:only|just) [^,.!?;]{3,60},? but (?:also )?/i },
  { label: "unlock-power", reason: "“unlock the power/potential”", weight: 2, pattern: /unlock\w* the (?:power|potential|secrets|full)/i },
  { label: "harness-power", reason: "“harness the power”", weight: 2, pattern: /harness\w* the (?:power|potential)/i },
  { label: "whether-youre", reason: "“whether you're …” aside", weight: 1.5, pattern: /whether you'?re/i },
  { label: "not-just-about", reason: "“it's not just about”", weight: 2, pattern: /it'?s not just about/i },
  { label: "key-lies", reason: "“the key/secret lies in”", weight: 1, pattern: /the (?:key|secret|answer) (?:to [^,.!?]{3,40} )?lies in/i },
  { label: "one-thing-clear", reason: "“one thing is clear”", weight: 1, pattern: /one thing is (?:clear|certain)/i },
  { label: "as-an-ai", reason: "self-description as a model", weight: 4, pattern: /as an ai (?:language )?model/i },
  { label: "when-it-comes", reason: "“when it comes to”", weight: 1, pattern: /when it comes to/i },
  { label: "in-conclusion", reason: "“in conclusion / to sum up”", weight: 2, pattern: /(?:in conclusion|to sum up|all in all|in summary)/i },
  { label: "furthermore", reason: "formulaic transition (furthermore/moreover)", weight: 1, pattern: /(?:^|[.!?]\s+)(?:Furthermore|Moreover|Additionally|Consequently|Nevertheless|Nonetheless),/ },
  { label: "seamless", reason: "smoothness adverb (seamlessly/effortlessly)", weight: 1, pattern: /\b(?:seamless(?:ly)?|effortless(?:ly)?)\b/i },
  { label: "telltale-adjective", reason: "tell-tale adjective (robust, holistic, multifaceted…)", weight: 1, pattern: /\b(?:robust|holistic|multifaceted|nuanced|comprehensive|meticulous(?:ly)?|pivotal|paramount|invaluable)\b/i },
  { label: "telltale-verb", reason: "tell-tale verb/noun (underscore, foster, leverage…)", weight: 1.5, pattern: /\b(?:underscored?|foster(?:s|ed|ing)?|leverag\w+|elevat\w+|embark\w*|tapestry|beacon|symphony|game.?chang\w+)\b/i },
  { label: "crucial-essential", reason: "“crucial/essential/vital” emphasis", weight: 0.75, pattern: /\b(?:crucial|essential|vital)\b/i },
  { label: "ultimately", reason: "“ultimately” wrap-up", weight: 1, pattern: /(?:^|[.!?]\s+)Ultimately,/ },
];

/** Statistical analysis of one passage: per-sentence signal, rhythm, markers. */
export function analyzeStats(text: string): StatsReport {
  const spans = splitSentences(text);
  const words = spans.reduce((sum, span) => sum + span.words, 0);
  const perSentence = spans.map((span) => {
    let weight = 0;
    const reasons: string[] = [];
    const add = (marker: Marker, hits: number) => {
      weight += marker.weight * hits;
      if (!reasons.includes(marker.reason)) reasons.push(marker.reason);
    };
    for (const marker of MARKERS) {
      const matches = span.text.match(new RegExp(marker.pattern.source, marker.pattern.flags.includes("g") ? marker.pattern.flags : marker.pattern.flags + "g"));
      if (matches?.length) add(marker, matches.length);
    }
    const spacedDashes = (span.text.match(/ — | – /g) ?? []).length;
    if (spacedDashes > 0) {
      weight += 0.75 * Math.min(spacedDashes, 3);
      if (!reasons.includes("em-dash asides")) reasons.push("em-dash asides");
    }
    const semicolons = (span.text.match(/;\s/g) ?? []).length;
    if (semicolons > 0) {
      weight += 0.4 * Math.min(semicolons, 2);
      if (!reasons.includes("semicolon chains")) reasons.push("semicolon chains");
    }
    if (/\b[\w'’-]+,\s+[\w'’-]+,\s+and\s+[\w'’-]+/i.test(span.text)) {
      weight += 0.8;
      if (!reasons.includes("rule-of-three list")) reasons.push("rule-of-three list");
    }
    const normalized = Math.min(1, weight / (1 + span.words / 16));
    const statScore = clamp01(0.06 + 0.94 * normalized);
    return { text: span.text, words: span.words, statScore, reasons, weight };
  });

  const lengths = perSentence.filter((s) => s.words >= 3).map((s) => s.words);
  let burstiness: number | null = null;
  if (lengths.length >= 4) {
    const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
    const variance = lengths.reduce((acc, len) => acc + (len - mean) ** 2, 0) / lengths.length;
    burstiness = mean > 0 ? Math.sqrt(variance) / mean : 0;
  }
  const uniformity = burstiness == null ? 0 : clamp01(1 - burstiness / 0.6);
  const totalWeight = perSentence.reduce((sum, s) => sum + s.weight, 0);
  const densityNorm = words > 0 ? Math.min(1, (totalWeight * 100) / words / 4) : 0;
  const docStatScore = clamp01(0.05 + 0.55 * densityNorm + 0.4 * uniformity);

  const sentences: SentenceVerdict[] = perSentence.map(({ weight, ...rest }) => {
    const score = clamp01(0.72 * rest.statScore + 0.28 * docStatScore);
    const reasons = [...rest.reasons];
    if (uniformity > 0.55 && reasons.length === 0) {
      reasons.push("even sentence rhythm across the passage");
    }
    return { text: rest.text, words: rest.words, statScore: score, reasons: reasons.slice(0, 3) };
  });

  const markerCounts = new Map<string, number>();
  for (const sentence of perSentence) {
    for (const reason of sentence.reasons) {
      markerCounts.set(reason, (markerCounts.get(reason) ?? 0) + 1);
    }
  }
  const markers: MarkerReport[] = [...markerCounts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);

  return {
    sentences,
    words,
    characters: text.length,
    burstiness,
    docStatScore,
    markers,
  };
}

/** Group sentences into classifier-sized chunks (RoBERTa's 512-token window
 * fits ~300 words comfortably; characters are a safe proxy). */
export function chunkSentences(sentences: SentenceVerdict[], maxChars = 1700): ChunkGroup[] {
  const groups: ChunkGroup[] = [];
  let current: ChunkGroup = { text: "", words: 0, sentenceIndexes: [] };
  sentences.forEach((sentence, index) => {
    const addition = (current.text ? " " : "") + sentence.text.trim();
    if (current.text && current.text.length + addition.length > maxChars) {
      groups.push(current);
      current = { text: "", words: 0, sentenceIndexes: [] };
    }
    const piece = (current.text ? " " : "") + sentence.text.trim();
    current.text += piece;
    current.words += sentence.words;
    current.sentenceIndexes.push(index);
  });
  if (current.sentenceIndexes.length > 0) groups.push(current);
  return groups;
}

/** Blend the classifier's per-chunk probability with the statistical score:
 * the model carries the verdict, the signals carry the explanation. */
export function combine(
  stats: StatsReport,
  groups: ChunkGroup[],
  chunkScores: number[],
): CombinedResult {
  const sentences: CombinedSentence[] = stats.sentences.map((sentence, index) => {
    const groupIndex = groups.findIndex((group) => group.sentenceIndexes.includes(index));
    const model = groupIndex >= 0 ? (chunkScores[groupIndex] ?? 0) : 0;
    const final = clamp01(0.62 * model + 0.38 * sentence.statScore);
    return {
      text: sentence.text,
      scorePct: Math.round(final * 100),
      flagged: final >= FLAG_THRESHOLD,
      reasons: sentence.reasons,
    };
  });
  const totalWords = stats.words > 0 ? stats.words : 1;
  let modelWeighted = 0;
  groups.forEach((group, index) => {
    modelWeighted += group.words * (chunkScores[index] ?? 0);
  });
  modelWeighted /= totalWords;
  const overall = clamp01(0.78 * modelWeighted + 0.22 * stats.docStatScore);
  const overallPct = Math.round(overall * 100);
  return { overallPct, band: bandOf(overallPct), words: stats.words, characters: stats.characters, sentences };
}

export function bandOf(pct: number): "low" | "mixed" | "high" {
  return pct <= 33 ? "low" : pct <= 66 ? "mixed" : "high";
}

/** The plain-text report behind the free download. */
export function reportText(result: CombinedResult, disclaimer: string, title: string): string {
  const lines: string[] = [];
  lines.push(title);
  lines.push("");
  lines.push(`Overall AI likelihood: ${result.overallPct}%`);
  lines.push(`Words checked: ${result.words}`);
  lines.push("");
  lines.push("Sentences (AI likelihood per sentence):");
  for (const sentence of result.sentences) {
    const flag = sentence.flagged ? " [flagged]" : "";
    lines.push(`  ${sentence.scorePct}%${flag} — ${sentence.text.trim()}`);
    if (sentence.flagged && sentence.reasons.length > 0) {
      lines.push(`      reasons: ${sentence.reasons.join("; ")}`);
    }
  }
  lines.push("");
  lines.push(disclaimer);
  return lines.join("\n");
}
