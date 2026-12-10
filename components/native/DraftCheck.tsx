"use client";

import { useId, useRef, useState } from "react";
import { scoreDraft, percent, type DraftScore } from "@/lib/detect";
import { extractFile, ExtractError } from "@/lib/extract-text";
import { SAMPLE_TEXT } from "@/lib/sample-text";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import { OfferCard, WaitCompare, PaywallMoments } from "@/components/Paywall";

const PRO_HREF = "/api/pay/checkout?plan=pro_monthly";
const OFFER = {
  id: "pro_monthly",
  tierId: "pro_monthly",
  button: "",
  terms: "",
  href: PRO_HREF,
};

type Phase = "idle" | "working" | "done" | "error";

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
    const source = text;
    await new Promise((r) => setTimeout(r, 40));
    try {
      const scored = scoreDraft(source);
      if (scored.sentences.length === 0) {
        setPhase("error");
        setError(t.errorEmpty);
        return;
      }
      setProgress(100);
      setResult(scored);
      setPhase("done");
    } catch {
      setPhase("error");
      setError(t.errorGeneric);
    }
  }

  const offer = { ...OFFER, button: t.offerButton, terms: t.offerTerms };
  const flagged = result
    ? result.sentences.filter((s) => percent(s.score) >= threshold).length
    : 0;

  return (
    <PaywallMoments>
      <div className="sheet" data-tool="draft-check" data-capability="draft-check" data-operation="check" id="draft-check">
        <p className="sheet-kicker">{t.textHint}</p>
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
              if (phase === "done" || phase === "error") resetResult();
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

        <button
          type="button"
          className="check"
          data-tool-action="check"
          aria-disabled={ready && phase !== "working" ? undefined : "true"}
          aria-busy={phase === "working" ? "true" : undefined}
          onClick={() => void check()}
        >
          {phase === "working" ? t.checking : ready ? t.checkReady : t.checkWait}
        </button>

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
            <WaitCompare
              offer={offer}
              title={t.waitNote}
              freeSeconds={12}
              paidSeconds={4}
              freeLabel={t.checking}
              paidLabel={t.offerButton}
              dismissLabel={t.notNow}
            />
          </div>
        ) : null}

        {phase === "done" && result ? (
          <div className="result" data-tool-output="" data-state="answered">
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
            <button type="button" className="linkish again" onClick={() => resetResult()}>
              {t.again}
            </button>
            <OfferCard
              moment="result"
              offer={offer}
              title={t.offerTitle}
              bullets={[t.offerBullet1, t.offerBullet2, t.offerBullet3]}
              workaround={t.offerBody}
            />
          </div>
        ) : null}
      </div>
    </PaywallMoments>
  );
}
