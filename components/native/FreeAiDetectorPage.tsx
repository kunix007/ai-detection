import type { Route, SiteConfig } from "../../lib/site-config";
import type { PageContent } from "../../lib/content";
import Link from "next/link";
import { formatLastUpdated, formatMessage, uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { DraftSheet } from "./DraftSheet";
import { PageSections, type SectionFigure } from "./PageSections";
import { RichText } from "./RichText";

const figures: Record<string, SectionFigure> = {
  "how-it-runs-locally": {
    src: "/images/laptop-evening.png",
    alt: "An open laptop on a wooden table in dim evening light, a printed magazine lying beside it.",
    caption:
      "The scoring runs inside this browser tab: the draft never leaves your machine, whatever the hour.",
  },
};

export function FreeAiDetectorPage({ route, config, content }: { route: Route; config: SiteConfig; content: PageContent }) {
  const t = uiStringsFor(config.language);
  const lastModified = route.lastModified;
  return (
    <>
      <SiteHeader config={config} currentPath="/free-ai-detector/" />
      <main id="main">
        <section className="tool-first" id="draft-check">
          <div className="page-inner">
            <h1>{content.h1}</h1>
            <DraftSheet
              t={t}
              mode="both"
              toolId="file-score"
              salesOpen={config.publicSalesAllowed === true}
            />
            <RichText className="lede lede-under" text={content.heroText} />
          </div>
        </section>
        <PageSections content={content} toolHref="#draft-check" toolLabel={t.checkAgain} figures={figures} />
        <div className="page-inner">
          <p className="ss-hint">
            Starting from a saved file rather than text on your clipboard?{" "}
            <Link href="/ai-detector-for-pdf-docx/">the PDF &amp; DOCX detector</Link> runs the same check on the document itself.
          </p>
        </div>
        <div className="page-inner">
          <p className="back-to-tool">
            The sheet above is the whole check: paste your draft in, and the scores appear beside each sentence.{" "}
            <Link className="closing-action" href="#draft-check">{t.checkNeedText}</Link>
          </p>
        </div>
        {lastModified ? (
          <div className="page-inner">
            <p className="ss-hint">
              <time dateTime={lastModified}>{formatMessage(t.lastUpdated, { date: formatLastUpdated(lastModified, config.language) })}</time>
            </p>
          </div>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
