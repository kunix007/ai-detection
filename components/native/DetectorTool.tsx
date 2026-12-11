"use client";

// DetectorTool — the site's checker sheet: one warm sheet on the indigo
// field, drawn exactly as the approved comp draws it. Two tool specs share
// the sheet: paste-check (the textarea and the primary button) and
// file-check (the Choose file row with its own quiet action). The whole job
// runs on the visitor's device: lib/classifier loads the quantized RoBERTa
// weights into the browser once (WebGPU when present, WASM otherwise),
// lib/extract reads PDF/DOCX/TXT locally, lib/detector blends the model's
// chunk scores with the stylometric signals into one overall percentage and
// per-sentence flags with their reasons. Nothing is uploaded.

import { useCallback, useEffect, useRef, useState } from "react";
import {
  analyzeStats,
  chunkSentences,
  combine,
  reportText,
  type CombinedResult,
} from "@/lib/detector";
import { loadClassifier } from "@/lib/classifier";
import { extractText, ExtractError } from "@/lib/extract";
import { SAMPLE_TEXTS } from "@/lib/sample-texts";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";

type Phase = "idle" | "working" | "result" | "error";
type ErrorCode =
  | "empty"
  | "unsupported"
  | "too-large"
  | "unreadable"
  | "model"
  | "generic";

type Run = {
  result: CombinedResult;
  backend: string;
  credit: string | null;
};

type Props = {
  s: UiStrings;
  /** the file-check spec shares this sheet (both tool pages ship it) */
  withFiles?: boolean;
  /** the sheet opens with this text (the tool-default contract) */
  presetText: string;
  /** credit line shown while the standing preset itself is a sample */
  presetCredit?: string | null;
};

const bandOfPct = (pct: number): "low" | "mixed" | "high" =>
  pct <= 33 ? "low" : pct <= 66 ? "mixed" : "high";

function errorMessage(code: ErrorCode, isFile: boolean, s: UiStrings): string {
  switch (code) {
    case "empty":
      return isFile ? s.errEmptyFile : s.emptyError;
    case "unsupported":
      return s.errUnsupported;
    case "too-large":
      return s.errTooLarge;
    case "unreadable":
      return s.errUnreadable;
    case "model":
      return s.errModel;
    default:
      return s.errGeneric;
  }
}

export default function DetectorTool({
  s,
  withFiles = false,
  presetText,
  presetCredit = null,
}: Props) {
  const [text, setText] = useState(presetText);
  const [credit, setCredit] = useState<string | null>(presetCredit);
  const [file, setFile] = useState<File | null>(null);

  const [pastePhase, setPastePhase] = useState<Phase>("idle");
  const [filePhase, setFilePhase] = useState<Phase>("idle");
  const [pasteStage, setPasteStage] = useState<{ pct: number; line: string } | null>(null);
  const [fileStage, setFileStage] = useState<{ pct: number; line: string } | null>(null);
  const [pasteError, setPasteError] = useState<ErrorCode | null>(null);
  const [fileError, setFileError] = useState<ErrorCode | null>(null);
  const [pasteRun, setPasteRun] = useState<Run | null>(null);
  const [fileRun, setFileRun] = useState<Run | null>(null);
  const [savedNote, setSavedNote] = useState(false);
  const [fileOpen, setFileOpen] = useState(false);
  const [samplesTried, setSamplesTried] = useState(0);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pasteResultRef = useRef<HTMLDivElement>(null);
  const fileResultRef = useRef<HTMLDivElement>(null);

  const busy = pastePhase === "working" || filePhase === "working";
  const pasteReady = text.trim().length > 0;
  const nextSampleTitle = (s[
    SAMPLE_TEXTS[samplesTried % SAMPLE_TEXTS.length].titleKey as keyof UiStrings
  ] ?? "") as string;

  // The shared scoring pipeline: model (downloads once, cached after), the
  // statistical analysis, then chunk-by-chunk classification with live
  // progress, then the calibrated blend.
  const scoreInto = useCallback(
    async (raw: string, isFile: boolean, runCredit: string | null) => {
      const setPhase = isFile ? setFilePhase : setPastePhase;
      const setError = isFile ? setFileError : setPasteError;
      const setRun = isFile ? setFileRun : setPasteRun;
      const setStage = isFile ? setFileStage : setPasteStage;
      setRun(null);
      setError(null);
      setPhase("working");
      setSavedNote(false);
      try {
        const from = isFile ? 20 : 2;
        setStage({ pct: from, line: s.workLoadStart });
        const classifier = await loadClassifier((progress) => {
          const total = progress.totalBytes || 125_855_419;
          const share = Math.min(1, progress.loadedBytes / total);
          setStage({
            pct: from + Math.round(share * (58 - from)),
            line: formatMessage(s.workLoad, {
              loaded: (progress.loadedBytes / 1048576).toFixed(1),
              total: (total / 1048576).toFixed(0),
            }),
          });
        });
        setStage({ pct: 60, line: s.workReadSimple });
        const stats = analyzeStats(raw);
        const groups = chunkSentences(stats.sentences);
        const chunkScores: number[] = [];
        for (let i = 0; i < groups.length; i++) {
          setStage({
            pct: 62 + Math.round(((i + 1) / groups.length) * 38),
            line: formatMessage(s.workScore, { done: i + 1, total: groups.length }),
          });
          const scores = await classifier.scoreChunks([groups[i].text]);
          chunkScores.push(scores[0] ?? 0);
        }
        const result = combine(stats, groups, chunkScores);
        setStage(null);
        setRun({
          result,
          backend: classifier.backend === "webgpu" ? "WebGPU" : "WASM",
          credit: runCredit,
        });
        setPhase("result");
      } catch (error) {
        setStage(null);
        const code: ErrorCode =
          error instanceof ExtractError && error.code !== "empty"
            ? (error.code as ErrorCode)
            : "model";
        setError(code);
        setPhase("error");
      }
    },
    [s],
  );

  const runPaste = useCallback(() => {
    const raw = text.trim();
    if (!raw) {
      // Not ready: answer the press by pointing at the empty input.
      textareaRef.current?.focus();
      return;
    }
    if (busy) return;
    void scoreInto(raw, false, credit);
  }, [text, busy, credit, scoreInto]);

  const runFile = useCallback(async () => {
    if (!file) {
      // Not ready: answer the press by opening the picker.
      fileInputRef.current?.click();
      return;
    }
    if (busy) return;
    setFileRun(null);
    setFileError(null);
    setFilePhase("working");
    setSavedNote(false);
    setFileStage({ pct: 4, line: s.workReadSimple });
    try {
      const raw = await extractText(file, (progress) => {
        if (progress.stage === "reading") {
          setFileStage({
            pct: 4 + Math.round((progress.page / Math.max(1, progress.pages)) * 14),
            line: formatMessage(s.workRead, {
              page: progress.page,
              pages: progress.pages,
            }),
          });
        }
      });
      await scoreInto(raw, true, null);
    } catch (error) {
      setFileStage(null);
      const code: ErrorCode =
        error instanceof ExtractError
          ? error.code === "empty"
            ? "empty"
            : (error.code as ErrorCode)
          : "unreadable";
      setFileError(code);
      setFilePhase("error");
    }
  }, [file, busy, s, scoreInto]);

  const fillSample = useCallback(() => {
    if (busy) return;
    const sample = SAMPLE_TEXTS[samplesTried % SAMPLE_TEXTS.length];
    setSamplesTried((n) => n + 1);
    setFile(null);
    setFileRun(null);
    setFileError(null);
    setFilePhase("idle");
    setFileStage(null);
    setText(sample.text);
    setCredit(sample.credit);
    void scoreInto(sample.text, false, sample.credit);
  }, [busy, samplesTried, scoreInto]);

  const clearAll = useCallback(() => {
    if (busy) return;
    setText("");
    setCredit(null);
    setFile(null);
    setPasteRun(null);
    setFileRun(null);
    setPasteError(null);
    setFileError(null);
    setPastePhase("idle");
    setFilePhase("idle");
    setPasteStage(null);
    setFileStage(null);
    setSavedNote(false);
  }, [busy]);

  const downloadReport = useCallback(
    (run: Run, title: string) => {
      const body = reportText(run.result, s.disclaimer, title);
      const blob = new Blob([body], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "ai-detection-report.txt";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setSavedNote(true);
    },
    [s],
  );

  // Bring the finished result into view without jumping past it.
  useEffect(() => {
    if (pastePhase !== "result" && filePhase !== "result") return;
    const node =
      pastePhase === "result" ? pasteResultRef.current : fileResultRef.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
  }, [pastePhase, filePhase]);

  const onTextChange = (value: string) => {
    setText(value);
    setCredit(null);
    if (pastePhase === "result" || pastePhase === "error") {
      setPastePhase("idle");
      setPasteRun(null);
      setPasteError(null);
    }
  };

  const sheetState = busy
    ? "working"
    : pastePhase === "result" || filePhase === "result"
      ? "result"
      : pastePhase === "error" || filePhase === "error"
        ? "error"
        : "idle";

  return (
    <div className="ss-tool-wrap" id="check">
      <section className="ss-tool" data-state={sheetState} aria-label={s.progressTitle}>
        <div className="ss-tool-body" data-split>
          <div className="ss-tool-part paste">
            <section
              data-capability="paste-check"
              data-operation="tool-spec"
              data-state={pastePhase}
              data-error={pasteError ?? undefined}
            >
              <label className="ss-label" htmlFor="check-text">
                {s.textLabel}
              </label>
              <textarea
                id="check-text"
                ref={textareaRef}
                data-tool-input="text"
                placeholder={s.textPlaceholder}
                value={text}
                onChange={(event) => onTextChange(event.target.value)}
                spellCheck={false}
              />
              <div className="meta-row">
                <span className="meta-note">
                  {formatMessage(s.charCount, { count: text.length })}
                </span>
                <button type="button" className="quiet-link" onClick={fillSample}>
                  {samplesTried === 0
                    ? s.trySample
                    : formatMessage(s.trySampleNext, { title: nextSampleTitle })}
                </button>
                <button type="button" className="quiet-link" onClick={clearAll}>
                  {s.clear}
                </button>
              </div>
              {withFiles ? (
                <details
                  className="file-fold"
                  open={fileOpen}
                  onToggle={(event) => setFileOpen(event.currentTarget.open)}
                >
                  <summary>{s.checkAFile}</summary>
                  <section
                    className="file-spec"
                  data-capability="file-check"
                  data-operation="tool-spec"
                  data-state={filePhase}
                  data-error={fileError ?? undefined}
                >
                  <input
                    ref={fileInputRef}
                    id="check-file"
                    type="file"
                    className="ss-file-input"
                    data-tool-input="file"
                    accept=".pdf,.docx,.txt,.md,application/pdf,text/plain,text/markdown"
                    aria-label={s.chooseFile}
                    tabIndex={-1}
                    onChange={(event) => {
                      const chosen = event.target.files?.[0] ?? null;
                      setFile(chosen);
                      setFileRun(null);
                      setFileError(null);
                      setFilePhase("idle");
                      setFileStage(null);
                      event.target.value = "";
                    }}
                  />
                  <div className="meta-row">
                    <button
                      type="button"
                      className="ss-choose"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {file ? s.replaceFile : s.chooseFile}
                    </button>
                    <span className="file-name">
                      {file ? formatMessage(s.fileChosen, { name: file.name }) : s.fileHint}
                    </span>
                    <button
                      type="button"
                      className="quiet-link"
                      data-jtbd-action
                      onClick={() => void runFile()}
                    >
                      {file ? s.checkFile : s.checkFileEmpty}
                    </button>
                  </div>
                  {filePhase === "working" && fileStage ? (
                    <div className="work-box">
                      <p className="stage-line" aria-live="polite">
                        {fileStage.line}
                      </p>
                      <div
                        className="bar"
                        role="progressbar"
                        aria-label={s.barLabel}
                        aria-valuenow={fileStage.pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div className="bar-fill" style={{ width: `${fileStage.pct}%` }} />
                      </div>
                    </div>
                  ) : null}
                  {fileError ? (
                    <p className="error-line" role="alert">
                      {errorMessage(fileError, true, s)}
                    </p>
                  ) : null}
                  {fileRun ? (
                    <div
                      data-tool-output
                      className="result"
                      ref={fileResultRef}
                      role="region"
                      aria-label={s.resultHeading}
                    >
                      <ResultView
                        run={fileRun}
                        s={s}
                        onDownload={() => downloadReport(fileRun, file?.name ?? s.textLabel)}
                        savedNote={savedNote}
                      />
                    </div>
                  ) : null}
                </section>
                </details>
              ) : null}
              <div className="capability-actions">
                <button
                  type="button"
                  className="ss-primary"
                  data-jtbd-action
                  aria-disabled={pasteReady ? undefined : true}
                  onClick={runPaste}
                >
                  {pastePhase === "working"
                    ? s.primaryWorking
                    : pasteReady
                      ? s.primaryReady
                      : s.primaryNotReady}
                </button>
              </div>
              <p className="ss-privacy">{s.privacyLine}</p>
              {pastePhase === "working" && pasteStage ? (
                <div className="work-box">
                  <p className="stage-line" aria-live="polite">
                    {pasteStage.line}
                  </p>
                  <div
                    className="bar"
                    role="progressbar"
                    aria-label={s.barLabel}
                    aria-valuenow={pasteStage.pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div className="bar-fill" style={{ width: `${pasteStage.pct}%` }} />
                  </div>
                </div>
              ) : null}
              {pasteError ? (
                <p className="error-line" role="alert">
                  {errorMessage(pasteError, false, s)}
                </p>
              ) : null}
              {pasteRun ? (
                <div
                  data-tool-output
                  className="result"
                  ref={pasteResultRef}
                  role="region"
                  aria-label={s.resultHeading}
                >
                  <ResultView
                    run={pasteRun}
                    s={s}
                    onDownload={() => downloadReport(pasteRun, s.progressTitle)}
                    savedNote={savedNote}
                  />
                </div>
              ) : null}
            </section>
          </div>
          <div className="ss-tool-part margin" aria-hidden="true" />
        </div>
      </section>
    </div>
  );
}

function ResultView({
  run,
  s,
  onDownload,
  savedNote,
}: {
  run: Run;
  s: UiStrings;
  onDownload: () => void;
  savedNote: boolean;
}) {
  const { result } = run;
  const flagged = result.sentences.filter((sentence) => sentence.flagged).length;
  const band =
    result.band === "low" ? s.bandLow : result.band === "high" ? s.bandHigh : s.bandMixed;
  return (
    <>
      <div className="overall-row">
        <span className="overall-num">{result.overallPct}%</span>
        <span className="overall-band">{band}</span>
      </div>
      <p className="meta-note">
        {formatMessage(s.flaggedCount, { flagged, total: result.sentences.length })}
      </p>
      <div
        className="meter"
        role="img"
        aria-label={`${result.overallPct}% — ${band}`}
      >
        <div className="meter-fill" style={{ width: `${result.overallPct}%` }} />
      </div>
      <ul className="legend" aria-label={s.legendHeading}>
        <li>
          <span className="legend-swatch band-low" aria-hidden="true" />
          {s.legendLow}
        </li>
        <li>
          <span className="legend-swatch band-mid" aria-hidden="true" />
          {s.legendMixed}
        </li>
        <li>
          <span className="legend-swatch band-high" aria-hidden="true" />
          {s.legendHigh}
        </li>
      </ul>
      <div className="result-lines">
        <div className="result-para">
          {result.sentences.map((sentence, index) => (
            <div key={index}>
              <div
                className="srow"
                data-band={sentence.flagged ? "high" : bandOfPct(sentence.scorePct)}
              >
                <span className="stext">{sentence.text.trim()}</span>
                <b className="sscore">{sentence.scorePct}%</b>
              </div>
              {sentence.flagged && sentence.reasons.length > 0 ? (
                <p className="sreason">
                  {s.reasonLabel}: {sentence.reasons.join("; ")}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      </div>
      <p className="result-foot">
        <strong>{s.disclaimer}</strong>
        {result.words < 60 ? ` ${s.shortCaveat}` : null}
      </p>
      <p className="result-foot">{formatMessage(s.modelNote, { backend: run.backend })}</p>
      {run.credit ? <p className="result-foot">{run.credit}</p> : null}
      <p className="result-foot">
        <button type="button" className="quiet-link" onClick={onDownload}>
          {s.downloadReport}
        </button>
        {savedNote ? <span className="meta-note"> {s.savedNote}</span> : null}
      </p>
    </>
  );
}
