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
            Writing an essay right now? The same detector has a step-by-step student walkthrough:{" "}
            <Link href="/ai-detector-for-students/">check your draft before you submit</Link>. And if the
            question is ChatGPT specifically, the same engine runs framed for that:{" "}
            <Link href="/chatgpt-detector/">check text for ChatGPT-style writing</Link>.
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
