import type { SiteConfig } from "../../lib/site-config";
import { normalizeRoutePath } from "../../lib/site-config";
import type { PageContent } from "../../lib/content";
import { formatMessage, uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { DraftSheet } from "./DraftSheet";
import { PageSections, type SectionFigure } from "./PageSections";
import { RichText } from "./RichText";

const figures: Record<string, SectionFigure> = {
  "what-the-score-means": {
    src: "/images/marked-draft.png",
    alt: "A hand drawing a green highlighter down the lines of an open printed book, with reading glasses on the desk beside it.",
    caption:
      "Marking a page by hand is the habit the sheet automates: each sentence read on its own, its score left in the margin beside it.",
  },
  "when-to-check": {
    src: "/images/two-readers.png",
    alt: "Two readers sitting on a yellow sofa going over the same papers in an orange folder, one pointing at a page.",
    caption:
      "A check reads like a second reader's notes on the same pages — it starts the conversation, it does not end it.",
  },
};

// "2026-12-11" → "December 11, 2026", fixed to UTC so the static export and
// any later hydration render the same words. Unparseable input falls back to
// the ISO date itself rather than hiding the marker.
function formatLastUpdated(iso: string, language: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(language || "en", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(date);
}

export function HomePage({ config, content }: { config: SiteConfig; content: PageContent }) {
  const t = uiStringsFor(config.language);
  const lastModified = config.routes.find((route) => normalizeRoutePath(route.path) === "/")?.lastModified;
  return (
    <>
      <SiteHeader config={config} currentPath="/" />
      <main id="main">
        <section className="tool-first" id="draft-check">
          <div className="page-inner">
            <h1>{content.h1}</h1>
            <DraftSheet
              t={t}
              mode="both"
              toolId="paste-score"
              also="file-score"
              salesOpen={config.publicSalesAllowed === true}
            />
            <RichText className="lede lede-under" text={content.heroText} />
          </div>
        </section>
        <PageSections content={content} toolHref="#draft-check" toolLabel={t.checkAgain} figures={figures} />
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
