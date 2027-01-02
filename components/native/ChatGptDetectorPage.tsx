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
// A ChatGPT-shaped sample we wrote for visitors to try the sheet with
// (our own text, released with the page): hedged, evenly paced, list-minded.
const CHATGPT_SAMPLE =
  "Certainly! Here is an overview of the topic. First, it is important to note that context shapes every conclusion. Furthermore, several key factors contribute to the outcome, and each has been weighed carefully in turn. Additionally, it is worth mentioning that individual circumstances vary. In summary, a balanced approach is recommended, and further research will continue to shed light on this evolving area.";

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
              placeholder={t.draftPlaceholderChatgpt}
              sample={CHATGPT_SAMPLE}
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
