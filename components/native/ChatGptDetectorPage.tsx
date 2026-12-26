import type { Route, SiteConfig } from "../../lib/site-config";
import type { PageContent } from "../../lib/content";
import Link from "next/link";
import { formatLastUpdated, formatMessage, uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { DraftSheet } from "./DraftSheet";
import { PageSections } from "./PageSections";
import { RichText } from "./RichText";

/**
 * /chatgpt-detector/ — a tool-variant page in the same family as
 * /canvas-ai-detector/ and /free-ai-detector/: the same header, footer, type,
 * palette and section components, and the same browser-based DraftSheet
 * engine framed for ChatGPT-style text. No new tool, no sign-in, no upload,
 * no price.
 */
export function ChatGptDetectorPage({ route, config, content }: { route: Route; config: SiteConfig; content: PageContent }) {
  const t = uiStringsFor(config.language);
  const lastModified = route.lastModified;
  return (
    <>
      <SiteHeader config={config} currentPath="/chatgpt-detector/" />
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
          <p className="ss-hint">
            Not asking about ChatGPT specifically? The same detector runs for any draft, with the full
            walkthrough and file upload:{" "}
            <Link href="/free-ai-detector/">check your text free, no sign-up</Link>.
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
