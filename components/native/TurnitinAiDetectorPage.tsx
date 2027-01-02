import type { NativeRouteProps } from "./registry";
import { formatLastUpdated, formatMessage, uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { PageSections } from "./PageSections";
import { RichText } from "./RichText";

type Ui = ReturnType<typeof uiStringsFor>;

/**
 * A schematic of the report the copy describes, drawn in the site's own
 * tokens: one percentage above the qualifying prose, blue highlight bands
 * where the flags cluster (introduction, one transition, conclusion), the
 * argument body unmarked, and the asterisked low-confidence variant beside
 * the legend. Redacted sentence bars, not invented text — the numbers are
 * the worked example's own figures from the section above.
 */
const REPORT_LINES: Array<[y: number, width: number, flagged: boolean]> = [
  [114, 340, true],
  [132, 300, true],
  [150, 560, false],
  [168, 520, false],
  [186, 560, false],
  [204, 480, false],
  [222, 220, true],
  [240, 540, false],
  [258, 500, false],
  [276, 360, true],
  [294, 300, true],
];

function ReportSchematic({ t }: { t: Ui }) {
  const sans = "var(--font-sans)";
  return (
    <figure className="report-figure">
      <svg viewBox="0 0 640 392" aria-hidden="true" focusable="false">
        <rect x="20" y="16" width="600" height="292" rx="8" fill="#FFFFFF" stroke="var(--paper-line)" />
        <rect x="40" y="40" width="308" height="34" rx="7" fill="var(--report-blue)" />
        <text x="56" y="62" fill="var(--on-accent)" fontSize="15" fontFamily={sans}>
          {formatMessage(t.turnitinScoreLabel, { value: "31" })}
        </text>
        <rect x="40" y="90" width="210" height="12" rx="6" fill="var(--ink)" />
        {REPORT_LINES.map(([y, w, flagged], i) => (
          <rect
            key={i}
            x="40"
            y={y}
            width={w}
            height="14"
            rx="7"
            fill={flagged ? "var(--report-blue-band)" : "var(--paper-soft)"}
            stroke={flagged ? "var(--report-blue)" : "var(--paper-line)"}
            strokeWidth={flagged ? 1 : 1}
          />
        ))}
        <rect x="20" y="326" width="26" height="14" rx="7" fill="var(--report-blue-band)" stroke="var(--report-blue)" />
        <text x="54" y="338" fill="var(--ink)" fontSize="13" fontFamily={sans}>
          {t.turnitinLegendFlagged}
        </text>
        <rect x="316" y="326" width="26" height="14" rx="7" fill="var(--paper-soft)" stroke="var(--paper-line)" />
        <text x="350" y="338" fill="var(--ink)" fontSize="13" fontFamily={sans}>
          {t.turnitinLegendPlain}
        </text>
        <text x="20" y="368" fill="var(--ink-muted)" fontSize="14" fontFamily={sans}>
          {formatMessage(t.turnitinScoreLabel, { value: "24" })}*
        </text>
        <text x="20" y="386" fill="var(--ink-muted)" fontSize="12.5" fontFamily={sans}>
          {t.turnitinAsteriskNote}
        </text>
      </svg>
      <figcaption>{t.turnitinFigureCaption}</figcaption>
    </figure>
  );
}

/**
 * /turnitin-ai-detector/ — a guide page in the same family as /about/: the
 * same header, footer, type and section components, no tool of its own. Its
 * job is to answer the self-check question and hand the reader to the
 * browser-based detector, which the frozen copy already does in its body and
 * closing action. The schematic under "Reading the score" is the picture of
 * the work; no whole tool is repeated here.
 */
export function TurnitinAiDetectorPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const cta = content.ctas?.[0];
  return (
    <>
      <SiteHeader config={config} currentPath="/turnitin-ai-detector/" />
      <main id="main" className="page-main about-page">
        <header className="page-intro">
          <h1>{content.h1}</h1>
          {content.heroHint ? <p className="ss-hint">{content.heroHint}</p> : null}
          {content.heroText ? (
            <RichText as="p" className="lede" text={content.heroText} />
          ) : null}
          {cta ? (
            <p className="back-to-tool">
              <a className="closing-action" href={cta.href}>
                {cta.label}
              </a>
            </p>
          ) : null}
        </header>
        <PageSections content={content} media={{ "reading-the-score": <ReportSchematic t={t} /> }} />
        {route.lastModified ? (
          <p className="ss-hint">
            <time dateTime={route.lastModified}>
              {formatMessage(t.lastUpdated, { date: formatLastUpdated(route.lastModified, config.language) })}
            </time>
          </p>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
