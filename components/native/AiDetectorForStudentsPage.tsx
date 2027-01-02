import type { Route, SiteConfig } from "../../lib/site-config";
import type { PageContent } from "../../lib/content";
import Link from "next/link";
import { formatLastUpdated, formatMessage, uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { DraftSheet } from "./DraftSheet";
import { PageSections, type SectionFigure } from "./PageSections";
import { RichText } from "./RichText";

export function AiDetectorForStudentsPage({ route, config, content }: { route: Route; config: SiteConfig; content: PageContent }) {
  const t = uiStringsFor(config.language);
  const lastModified = route.lastModified;
  const figures: Record<string, SectionFigure> = {
    "why-original-writing-gets-flagged": {
      src: "/images/marked-draft.png",
      alt: "A hand holding a green highlighter marks one sentence near the margin of an open printed book.",
      caption:
        "A flag works like a highlighter mark: it points at the sentence worth rereading, not at a verdict.",
    },
  };
  return (
    <>
      <SiteHeader config={config} currentPath="/ai-detector-for-students/" />
      <main id="main">
        <section className="tool-first" id="draft-check">
          <div className="page-inner">
            <h1>{content.h1}</h1>
            <DraftSheet
              t={t}
              mode="both"
              placeholder={t.draftPlaceholderStudents}
              salesOpen={config.publicSalesAllowed === true}
            />
            <RichText className="lede lede-under" text={content.heroText} />
          </div>
        </section>
        <PageSections content={content} toolHref="#draft-check" toolLabel={t.checkAgain} figures={figures} />
        <div className="page-inner">
          <p className="ss-hint">
            Your draft already saved as a PDF or DOCX?{" "}
            <Link href="/ai-detector-for-pdf-docx/">check the exported file itself</Link> instead of pasting it back in.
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
