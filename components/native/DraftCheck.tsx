"use client";

import { useId, useRef, useState } from "react";
import { scoreDraft, percent, type DraftScore } from "@/lib/detect";
import { extractFile, ExtractError } from "@/lib/extract-text";
import { SAMPLE_TEXT } from "@/lib/sample-text";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import { PaywallMoments } from "@/components/Paywall";
import { recordEvent } from "@/lib/events";

type Phase = "idle" | "working" | "success" | "error";

export function DraftCheck({ t }: { t: UiStrings }) {
  const textId = useId();
  const fileId = useId();
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [threshold, setThreshold] = useState(50);
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(8);
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<DraftScore | null>(null);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const attempt = useRef(0);
  const ready = text.trim().length > 0 || fileName.length > 0;

  function resetResult() {
    setResult(null);
    setPhase("idle");
    setError("");
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setFileName(file.name);
    setError("");
    setPhase("working");
    setStage(t.progressExtract);
    setProgress(18);
    try {
      const extracted = await extractFile(file);
      setText(extracted);
      setProgress(46);
      setPhase("idle");
    } catch (err) {
      setPhase("error");
      setFileName("");
      if (err instanceof ExtractError) {
        setError(
          err.code === "too-large"
            ? t.errorTooLarge
            : err.code === "unsupported"
              ? t.errorUnsupported
              : err.code === "empty"
                ? t.errorEmpty
                : t.errorUnreadable,
        );
      } else {
        setError(t.errorGeneric);
      }
    }
  }

  async function check() {
    if (!ready) {
      textRef.current?.focus();
      setError(t.errorEmpty);
      return;
    }
    setError("");
    setPhase("working");
    setStage(t.progressScore);
    setProgress(62);
    attempt.current += 1;
    recordEvent("task_start", {
      tool: "draft-check",
      attempt_id: attempt.current,
      ...(attempt.current > 1 ? { retry: true } : {}),
    });
    const source = text;
    await new Promise((r) => setTimeout(r, 40));
    try {
      const scored = scoreDraft(source);
      if (scored.sentences.length === 0) {
        setPhase("error");
        setError(t.errorEmpty);
        recordEvent("task_error", { tool: "draft-check", attempt_id: attempt.current, reason: "empty" });
        return;
      }
      setProgress(100);
      setResult(scored);
      setPhase("success");
      recordEvent("task_complete", {
        tool: "draft-check",
        attempt_id: attempt.current,
        overall: percent(scored.overall),
        sentences: scored.sentences.length,
      });
    } catch {
      setPhase("error");
      setError(t.errorGeneric);
      recordEvent("task_error", { tool: "draft-check", attempt_id: attempt.current, reason: "error" });
    }
  }

  const flagged = result
    ? result.sentences.filter((s) => percent(s.score) >= threshold).length
    : 0;

  return (
    <PaywallMoments>
      <div className="sheet" data-tool="draft-check" data-capability="draft-check" data-operation="check" data-state={phase} id="draft-check">
        <p className="sheet-kicker">{t.textHint}</p>
        <p className="sample-credit" data-shipsite-example-credit="">{t.sampleCredit}</p>
        <label className="field" htmlFor={textId}>
          <span className="field-label">{t.textLabel}</span>
          <textarea
            id={textId}
            ref={textRef}
            data-tool-input="text"
            value={text}
            placeholder={t.textPlaceholder}
            rows={7}
            onChange={(e) => {
              setText(e.target.value);
              setFileName("");
              if (phase === "success" || phase === "error") resetResult();
            }}
          />
        </label>

        <div
          className={drag ? "drop is-over" : "drop"}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            void onFile(e.dataTransfer.files?.[0]);
          }}
        >
          <span className="field-label">{t.fileLabel}</span>
          <div className="drop-row">
            <label className="file-btn" htmlFor={fileId}>
              {t.chooseFile}
              <input
                id={fileId}
                ref={fileRef}
                data-tool-input="file"
                type="file"
                accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                onChange={(e) => void onFile(e.target.files?.[0])}
              />
            </label>
            {fileName ? <span className="file-name">{formatMessage(t.fileChosen, { name: fileName })}</span> : null}
          </div>
        </div>

        <div className="controls">
          <label className="threshold">
            <span>{t.thresholdLabel}</span>
            <input
              type="range"
              min={20}
              max={90}
              step={5}
              value={threshold}
              aria-valuetext={formatMessage(t.thresholdValue, { n: threshold })}
              onChange={(e) => setThreshold(Number(e.target.value))}
            />
            <output>{formatMessage(t.thresholdValue, { n: threshold })}</output>
          </label>
          <button
            type="button"
            className="linkish"
            data-shipsite-example=""
            onClick={() => {
              setText(SAMPLE_TEXT);
              setFileName("");
              resetResult();
            }}
          >
            {t.sample}
          </button>
          <button
            type="button"
            className="linkish"
            onClick={() => {
              setText("");
              setFileName("");
              resetResult();
              if (fileRef.current) fileRef.current.value = "";
            }}
          >
            {t.clear}
          </button>
        </div>

        <div className="capability-actions">
        <button
          type="button"
          className="check primary"
          data-tool-action="check"
          data-jtbd-action="check"
          aria-disabled={ready && phase !== "working" ? undefined : "true"}
          aria-busy={phase === "working" ? "true" : undefined}
          onClick={() => void check()}
        >
          {phase === "working" ? t.checking : ready ? t.checkReady : t.checkWait}
        </button>
        </div>

        {error ? (
          <p className="sheet-error" role="alert">
            {error}
          </p>
        ) : null}

        {phase === "working" ? (
          <div className="wait">
            <div
              className="bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              aria-label={stage}
            >
              <span style={{ width: `${progress}%` }} />
            </div>
            <p className="stage">{stage}</p>
          </div>
        ) : null}

        {phase === "success" && result ? (
          <div className="result" data-tool-output="" data-state="success">
            <div className="overall">
              <p className="overall-num">{percent(result.overall)}%</p>
              <p className="overall-label">{t.resultOverall}</p>
              <p className="overall-meta">
                {formatMessage(t.resultCount, { flagged, total: result.sentences.length })}
                {" · "}
                {formatMessage(t.resultWords, { words: result.words })}
              </p>
            </div>
            <ol className="sentences">
              {result.sentences.map((row, i) => {
                const flaggedRow = percent(row.score) >= threshold;
                return (
                  <li key={i} className={flaggedRow ? "is-flagged" : "is-clear"}>
                    <p>{row.text}</p>
                    <span className="margin">
                      <b>{percent(row.score)}</b>
                      <small>{flaggedRow ? t.marginFlag : t.marginClear}</small>
                    </span>
                  </li>
                );
              })}
            </ol>
            <div className="result-actions">
              <button
                type="button"
                className="linkish"
                data-shipsite-export=""
                onClick={() => {
                  const lines = [
                    `AI detection report — ${percent(result.overall)}% overall`,
                    `${flagged} of ${result.sentences.length} sentences flagged at ${threshold}%`,
                    "",
                    ...result.sentences.map((row) => `${percent(row.score)}%  ${row.text}`),
                  ];
                  const blob = new Blob([lines.join("\n")], { type: "text/plain" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "ai-detection-report.txt";
                  document.body.appendChild(a);
                  a.click();
                  a.remove();
                  URL.revokeObjectURL(url);
                  recordEvent("export", { tool: "draft-check", format: "txt" });
                }}
              >
                Download report
              </button>
              <button type="button" className="linkish again" onClick={() => resetResult()}>
                {t.again}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </PaywallMoments>
  );
}
