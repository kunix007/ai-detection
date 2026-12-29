import type { Route, SiteConfig } from "../../lib/site-config";
import type { PageContent } from "../../lib/content";
import Link from "next/link";
import { formatLastUpdated, formatMessage, uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { DraftSheet } from "./DraftSheet";
import { PageSections } from "./PageSections";
import { RichText } from "./RichText";

/**
 * /ai-detector-for-pdf-docx/ — a tool-variant page in the same family as
 * /chatgpt-detector/ and /free-ai-detector/: the same header, footer, type,
 * palette and section components, and the same browser-based DraftSheet
 * engine, framed for a saved PDF or DOCX (the sheet's file picker is already
 * the upload control — no new tool, sign-in or price).
 */
export function AiDetectorForPdfDocxPage({ route, config, content }: { route: Route; config: SiteConfig; content: PageContent }) {
  const t = uiStringsFor(config.language);
  const lastModified = route.lastModified;
  const cta = content.ctas?.[0];
  return (
    <>
      <SiteHeader config={config} currentPath="/ai-detector-for-pdf-docx/" />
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
        <PageSections content={content} toolHref="#draft-check" toolLabel={t.checkAgain} />
        <div className="page-inner">
          {cta ? (
            <p className="ss-hint">
              <Link href={cta.href}>{cta.label}</Link>
            </p>
          ) : null}
          <p className="ss-hint">
            Working from notes or a draft still being written? The same detector covers pasted
            text end to end on the <Link href="/ai-detector-for-students/">students’ page</Link>{" "}
            and the <Link href="/ai-detector-for-essays/">essay walkthrough</Link>.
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
