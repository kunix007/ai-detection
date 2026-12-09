"use client";

import { useCallback, useId, useRef, useState } from "react";
import { checkText, countWords, splitSentences, type CheckResult } from "@/lib/detector";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";

type Phase = "idle" | "working" | "success" | "error";
type ProgressState = { stage: "download" | "load" | "score"; value: number };

export const SAMPLE_TEXT =
  "In today's fast-paced world, effective communication is more important than ever before. " +
  "It is essential to consider the various factors that contribute to successful collaboration. " +
  "Moreover, organizations must leverage innovative solutions to optimize their workflows and drive meaningful outcomes. " +
  "By embracing these strategies, teams can unlock new opportunities for growth and achieve lasting success.";

export function Detector({ t }: { t: UiStrings }) {
  const fieldId = useId();

  const thresholdId = useId();
  // The opening example: the source arrives filled with the spec's example
  // passage, so the first click runs the check. It is ordinary input, scored
  // only when the visitor presses the button (a result never appears unasked).
  const initial = t.toolExampleSource;
  const [text, setText] = useState(initial);
  const [pristine, setPristine] = useState(initial.trim().length > 0);
  const [focused, setFocused] = useState(false);
  const [threshold, setThreshold] = useState(40);
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState<ProgressState>({ stage: "download", value: 0 });
  const [result, setResult] = useState<CheckResult | null>(null);
  const [message, setMessage] = useState("");
  const sourceRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const run = useCallback(async () => {
    if (!text.trim()) {
      setPhase("error");
      setResult(null);
      setMessage(t.toolErrorEmpty);
      sourceRef.current?.focus();
      return;
    }
    setPhase("working");
    setMessage("");
    setResult(null);
    setProgress({ stage: "download", value: 0 });
    try {
      const checked = await checkText(text, (next) => setProgress(next));
      if (!checked.sentences.length) {
        setPhase("error");
        setMessage(t.toolEmptyOutput);
        return;
      }
      setResult(checked);
      setPhase("success");
      setProgress({ stage: "score", value: 1 });
      window.requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
    } catch (error) {
      setPhase("error");
      setResult(null);
      setMessage(error instanceof Error && error.message === "empty" ? t.toolErrorEmpty : t.toolErrorLoad);
    }
  }, [t, text]);

  const flagged = result ? result.sentences.filter((sentence) => sentence.score >= threshold) : [];
  const working = phase === "working";
  const percent = Math.round(progress.value * 100);
  const stageLabel =
    progress.stage === "download"
      ? formatMessage(t.stageDownload, { percent })
      : progress.stage === "load"
        ? t.stageLoad
        : formatMessage(t.stageScore, { percent });

  return (
    <div className="sheet" id="checker" data-capability="browser-ai-detector" data-operation="tool-spec" data-state={phase}>
      <p className="sheet-line">{t.toolSheetLine}</p>

      <label className="field-label" htmlFor={fieldId}>
        {t.toolLabel}
      </label>
      <textarea
        id={fieldId}
        ref={sourceRef}
        name="source"
        className="field-input"
        data-tool-input="source"
        value={text}
        data-pristine={pristine || undefined}
        onFocus={() => {
          if (pristine) {
            setText("");
            setPristine(false);
          }
          setFocused(true);
        }}
        onBlur={() => setFocused(false)}
        onChange={(event) => {
          setPristine(false);
          setText(event.target.value);
          if (message === t.toolErrorEmpty) setMessage("");
          if (phase === "error") setPhase("idle");
        }}
        placeholder={t.toolPlaceholder}
        spellCheck
      />
      <p className="field-hint">{t.toolHint}</p>

      <div className="controls">
        <div className="threshold">
          <label className="slider-legend" htmlFor={thresholdId}>
            {t.toolThresholdLabel}
          </label>
          <span className="threshold-field">
            <input
              id={thresholdId}
              type="number"
              min={5}
              max={95}
              step={5}
              value={threshold}
              className="field-number"
              data-tool-input="threshold"
              name="threshold"
              onChange={(event) => {
                const next = Number(event.target.value);
                setThreshold(Number.isFinite(next) ? Math.min(95, Math.max(5, Math.round(next))) : 40);
              }}
            />
            <span aria-hidden="true">{t.toolThresholdUnit}</span>
          </span>
        </div>
        <div className="control-links">
          <button
            type="button"
            className="quiet"
            data-shipsite-example
            onClick={() => {
              setText(SAMPLE_TEXT);
              setPristine(false);
            }}
          >
            {t.toolUseSample}
          </button>
          <button
            type="button"
            className="quiet"
            onClick={() => {
              setText("");
              setPristine(false);
              setResult(null);
              setPhase("idle");
              setMessage("");
              setProgress({ stage: "download", value: 0 });
              sourceRef.current?.focus();
            }}
          >
            {t.toolClear}
          </button>
          <span className="sheet-credit" data-shipsite-example-credit>
            {t.toolSampleCredit}
          </span>
        </div>
      </div>

      <button
        type="button"
        className="btn-primary submit"
        data-jtbd-action="run"
        data-action="run"
        aria-disabled={working || undefined}
        aria-busy={working}
        onClick={() => {
          if (working) return;
          void run();
        }}
      >
        {working ? t.toolRunning : t.toolStart}
      </button>

      {working ? (
        <div className="wait" data-tool-progress>
          <p className="stage" aria-live="polite">
            {stageLabel}
          </p>
          <div
            className="bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-label={t.toolProgressLabel}
          >
            <span style={{ width: `${Math.max(4, percent)}%` }} />
          </div>
          <p className="wait-note">{t.toolFirstRun}</p>
        </div>
      ) : null}

      {message ? (
        <p className="tool-error" role="alert" data-tool-error>
          {message}{" "}
          {phase === "error" && message !== t.toolErrorEmpty ? (
            <button type="button" className="quiet" onClick={() => void run()}>
              {t.toolRetry}
            </button>
          ) : null}
        </p>
      ) : null}

      <div ref={resultRef} data-tool-output>
        {result && phase === "success" ? (
          <div className="result" data-tool-result>
            <p className="verdict">{formatMessage(t.toolOverall, { percent: result.overall })}</p>
            <p className="verdict-tally">
              {formatMessage(t.toolTally, {
                count: result.sentences.length,
                flagged: flagged.length,
                threshold,
              })}
            </p>
            {flagged.length === 0 ? <p className="wait-note">{t.toolNoFlags}</p> : null}
            <div className="doc" role="list" aria-label={t.toolResultLabel}>
              {result.sentences.map((sentence, index) => {
                const isFlagged = sentence.score >= threshold;
                return (
                  <div
                    key={`${index}-${sentence.text.slice(0, 12)}`}
                    role="listitem"
                    className={isFlagged ? "s-row s--flag" : "s-row"}
                    data-sentence
                    data-score={sentence.score}
                  >
                    <span className="s-text">{sentence.text}</span>
                    <span className="s-score" role="note" aria-label={formatMessage(t.toolSentenceScore, { percent: sentence.score })}>
                      {Math.round(sentence.score)}%
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="result-foot">{formatMessage(t.toolWordsChecked, { count: countWords(text) })}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default Detector;
