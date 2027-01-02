"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { checkDraft, splitSentences, type DraftResult, type ProgressEvent } from "../../lib/detector";
import { extractText } from "../../lib/extract-text";
import { formatMessage, type UiStrings } from "../../lib/ui-strings";
import { track } from "../../lib/shipsite-events";
import { OfferCard, PaywallMoments, type PaywallOffer } from "../Paywall";

const SAMPLE =
  "The committee reviewed the draft on Tuesday and asked for a clearer methods section. Students should revise the paragraph that claims the model is always right. A detector can mark fluent non-native English as machine-like, so a mark is a cue to reread, not a finding.";

type Mode = "text" | "both";

// Why a run failed, so the error band can say so nearby and offer Retry.
type ErrorKind = "load" | "run" | null;

const MODEL_LOAD_MESSAGE =
  "The detector couldn't finish loading just now — usually a network hiccup. Tap Retry to try again.";
const MODEL_RUN_MESSAGE =
  "Something went wrong while checking the text. Tap Retry to try once more — if it keeps happening, reload the page and run it again.";
const RETRY_LABEL = "Retry";

export function DraftSheet({
  t,
  mode,
  placeholder,
  sample = SAMPLE,
  fileFirst = false,
  salesOpen = false,
}: {
  t: UiStrings;
  mode: Mode;
  placeholder?: string;
  sample?: string;
  /** /ai-detector-for-pdf-docx/: the file drop is the first control, and a chosen file extracts and scores in one action. */
  fileFirst?: boolean;
  salesOpen?: boolean;
}) {
  const [text, setText] = useState("");
  const [threshold, setThreshold] = useState(70);
  const [fileName, setFileName] = useState("");
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState("");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [errorKind, setErrorKind] = useState<ErrorKind>(null);
  const [result, setResult] = useState<DraftResult | null>(null);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const readingRef = useRef(false);
  const runAfterFileRef = useRef(false);
  const ready = text.trim().length > 0;
  // The sheet serves both declared tools: a paste scores with score-pasted-text, a chosen file with score-file.
  const laneTool = fileName ? "score-file" : "score-pasted-text";
  const shortPassage = ready && text.trim().split(/\s+/).length < 40;
  const working = busy || reading;
  // The entry offer of the pricing contract; while the site launches free (no checkout) the cards render nothing.
  const offer: PaywallOffer = {
    id: "pro-monthly",
    tierId: "pro",
    button: t.offerButton,
    terms: t.offerTerms,
    href: salesOpen ? "/api/pay/checkout?plan=pro" : "",
  };

  const downloadUrl = useMemo(() => {
    if (!result) return "";
    const body = result.sentences.map((sentence) => `${sentence.score}%\t${sentence.verdict}\t${sentence.text}`).join("\n");
    return URL.createObjectURL(new Blob([body], { type: "text/plain" }));
  }, [result]);

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  useEffect(() => {
    if (!result || !resultRef.current) return;
    const still = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resultRef.current.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
  }, [result]);

  function onProgress(event: ProgressEvent) {
    setStage(event.stage === "load" ? t.stageLoad : event.stage === "split" ? t.stageSplit : event.stage === "score" ? t.stageScore : t.stageOverall);
    setProgress(event.fraction);
  }

  async function run(source: string) {
    const trimmed = source.trim();
    if (!trimmed) {
      setError(t.emptyError);
      setErrorKind(null);
      setResult(null);
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true);
    setError("");
    setErrorKind(null);
    setResult(null);
    setOpenIndex(null);
    setProgress(0.05);
    setStage(t.stageSplit);
    track("tool_start", { tool: laneTool, from: fileName ? "file" : "paste" });
    try {
      const next = await checkDraft(trimmed, threshold, onProgress, controller.signal);
      if (!controller.signal.aborted) {
        setResult(next);
        track("result", { tool: laneTool, overall: next.overall, sentences: next.sentences.length });
      }
    } catch (caught) {
      // An aborted run was superseded by a newer one: the newer run owns the
      // error band, so no stale error is shown here.
      if (!controller.signal.aborted) {
        const cause = caught instanceof Error ? caught.message : "";
        if (cause === "model-load") {
          setError(MODEL_LOAD_MESSAGE);
          setErrorKind("load");
        } else if (cause === "extract" || cause === "unsupported") {
          setError(cause === "extract" ? t.extractError : t.unsupportedError);
          setErrorKind(null);
        } else if (cause === "empty") {
          setError(t.emptyError);
          setErrorKind(null);
        } else {
          setError(MODEL_RUN_MESSAGE);
          setErrorKind("run");
        }
      }
    } finally {
      if (abortRef.current === controller) {
        setBusy(false);
        abortRef.current = null;
      }
    }
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setFileName(file.name);
    if (fileFirst) runAfterFileRef.current = true;
    setError("");
    setErrorKind(null);
    setResult(null);
    setOpenIndex(null);
    readingRef.current = true;
    setReading(true);
    let extracted: Awaited<ReturnType<typeof extractText>>;
    try {
      extracted = await extractText(file);
    } catch {
      extracted = { ok: false, reason: "failed" };
    }
    readingRef.current = false;
    setReading(false);
    if (!extracted.ok) {
      runAfterFileRef.current = false;
      setError(extracted.reason === "unsupported" ? t.unsupportedError : t.extractError);
      return;
    }
    setText(extracted.text);
    if (runAfterFileRef.current) {
      runAfterFileRef.current = false;
      void run(extracted.text);
    }
  }

  function start() {
    if (busy) {
      abortRef.current?.abort();
      setBusy(false);
      return;
    }
    if (readingRef.current) {
      // The file is still being read: check it the moment its text is out.
      runAfterFileRef.current = true;
      return;
    }
    if (!ready) {
      if (fileFirst && fileRef.current) {
        // Nothing extracted yet: the primary control opens the file picker.
        fileRef.current.click();
        return;
      }
      document.getElementById("draft-text")?.focus();
      setError(t.emptyError);
      return;
    }
    void run(text);
  }

  function reason(verdict: DraftResult["sentences"][number]["verdict"]) {
    if (verdict === "machine") return t.reasonMachine;
    if (verdict === "human") return t.reasonHuman;
    return t.reasonUncertain;
  }

  const output = result
    ? `${result.overall}% ${result.sentences.map((sentence) => `${sentence.score}% ${sentence.text}`).join(" ")}`
    : "";

  const state = working ? "working" : error ? "error" : result ? "success" : "idle";

  const fileRow = (
    <div className="file-row">
          <svg className="file-icon" width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M6 3h6l4 4v10H6z" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M12 3v4h4" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          <label className="file-button">
            {fileFirst ? t.fileLabelFirst : t.fileLabel}
            <span className="file-choose" aria-hidden="true">{t.fileChoose}</span>
            <input
              ref={fileRef}
              data-tool-input="file"
              type="file"
              accept=".txt,.md,.docx,.pdf,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(event) => void onFile(event.target.files?.[0])}
            />
          </label>
          {fileName ? (
            <button
              type="button"
              className="text-action"
              data-action="file-clear"
              onClick={() => {
                setFileName("");
                runAfterFileRef.current = false;
                if (fileRef.current) fileRef.current.value = "";
              }}
            >
              {t.fileClear}
            </button>
          ) : null}
          {reading ? <span className="file-name">{t.fileReading}</span> : null}
          {fileName && !reading ? <span className="file-name">{formatMessage(t.fileChosen, { name: fileName })}</span> : null}
    </div>
  );

  const body = (
    <>
      <p className="sheet-kicker">{t.privacyLine}</p>
      {fileFirst ? fileRow : null}
      <p className="draft-label" id="draft-text-label">
        {t.draftLabel}
      </p>
      <textarea
        id="draft-text"
        aria-labelledby="draft-text-label"
        data-tool-input="text"
        value={text}
        placeholder={placeholder ?? t.draftPlaceholder}
        onChange={(event) => {
          setText(event.target.value);
          setResult(null);
          setError("");
          setErrorKind(null);
        }}
      />
      <p className="draft-hint">{t.draftHint}</p>
      <p className="draft-count" aria-live="polite">
        {formatMessage(t.characterCount, { count: text.length })} · {formatMessage(t.sentenceCount, { count: splitSentences(text).length })}
      </p>
      {!fileFirst ? fileRow : null}
      <details className="sheet-options">
        <summary>{t.optionsToggle}</summary>
        <div className="control-row">
          <label className="threshold" htmlFor="draft-threshold">
            {t.thresholdLabel}
            <input
              id="draft-threshold"
              type="range"
              min={50}
              max={90}
              value={threshold}
              onChange={(event) => setThreshold(Number(event.target.value))}
            />
            <output htmlFor="draft-threshold">{formatMessage(t.thresholdValue, { value: threshold })}</output>
          </label>
          <button
            type="button"
            className="text-action"
            data-action="sample"
            data-shipsite-example="sample-text"
            data-shipsite-sample="sample-text"
            onClick={() => {
              setText(sample);
              setError("");
              setErrorKind(null);
              setResult(null);
            }}
          >
            {t.sampleAction}
          </button>
          <button
            type="button"
            className="btn-outline"
            data-action="clear"
            onClick={() => {
              setText("");
              setResult(null);
              setError("");
              setErrorKind(null);
              setFileName("");
              runAfterFileRef.current = false;
            }}
          >
            {t.clearAction}
          </button>
          <p className="sheet-options-note">
            <a href="#limits">{t.methodLink}</a>
          </p>
        </div>
      </details>
      <p className="sheet-credit" data-shipsite-example-credit>
        {t.sampleCredit}
      </p>
      {!working && shortPassage ? (
        <p className="sheet-warning" role="note">
          {t.shortWarning}
        </p>
      ) : null}
      <button
        type="button"
        className={ready || working ? "primary" : "primary is-muted"}
        data-action="check"
        data-jtbd-action={laneTool}
        aria-busy={working}
        onClick={start}
      >
        {reading ? t.fileReading : busy ? t.stopCheck : ready ? t.checkReady : fileFirst ? t.filePrimary : t.checkNeedText}
      </button>
      {working ? (
        <div className="progress-block">
          <p>{stage}</p>
          <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-label={t.progressLabel}>
            <span style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
        </div>
      ) : null}
      {error ? (
        <div className="sheet-error" role="alert" data-tool-error data-error-reason={errorKind ?? "other"}>
          <span className="error-message">{error}</span>
          {errorKind && ready ? (
            <button
              type="button"
              className="error-retry"
              data-action="retry"
              onClick={() => void run(text)}
            >
              {RETRY_LABEL}
            </button>
          ) : null}
        </div>
      ) : null}
      {result ? (
        <div className="result" ref={resultRef} data-tool-output={output} data-state="success">
          <p className="overall">
            <span>{t.overallLabel}</span> {result.overall}%
          </p>
          <ul className="legend">
            <li className="mark-machine">{t.legendMachine}</li>
            <li className="mark-human">{t.legendHuman}</li>
            <li className="mark-uncertain">{t.legendUncertain}</li>
          </ul>
          <div className="sentences">
            {result.sentences.map((sentence, index) => (
              <p key={`${index}-${sentence.text.slice(0, 24)}`} className={`sentence mark-${sentence.verdict}`}>
                <button type="button" className="sentence-text" aria-expanded={openIndex === index} onClick={() => setOpenIndex(openIndex === index ? null : index)}>
                  {sentence.text}
                </button>
                <span className="margin-score">
                  <span aria-hidden="true">{sentence.score}%</span>
                  <span className="visually-hidden">{formatMessage(t.marginScore, { value: sentence.score })}</span>
                </span>
                {openIndex === index ? <span className="reason">{t.sentenceReason}: {reason(sentence.verdict)}</span> : null}
              </p>
            ))}
          </div>
          <p className="uncertain-line">{t.uncertainLine}</p>
          <p className="false-positive">{t.falsePositiveLine}</p>
          {downloadUrl ? (
            <a className="text-action" href={downloadUrl} download="draft-marks.txt" data-action="download">
              {t.downloadMarks}
            </a>
          ) : null}
          <OfferCard
            moment="result"
            offer={offer}
            title={t.offerTitle}
            bullets={[t.offerBullet1, t.offerBullet2, t.offerBullet3]}
            workaround={t.offerFreeLimits}
          />
        </div>
      ) : null}
    </>
  );

  return (
    <div
      className="sheet"
      data-tool="score-pasted-text"
      data-capability="score-file score-pasted-text"
      data-operation="tool-spec"
      data-instrument="draft-sheet"
      data-state={state}
    >
      <PaywallMoments>
        {mode === "both" ? (
        <div
          className="sheet-files"
        >
          {body}
        </div>
      ) : (
        body
      )}
      </PaywallMoments>
    </div>
  );
}
