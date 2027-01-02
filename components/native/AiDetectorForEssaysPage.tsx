import type { NativeRouteProps } from "./registry";
import Link from "next/link";
import { formatLastUpdated, formatMessage, uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { DraftSheet } from "./DraftSheet";
import { PageSections, type SectionFigure } from "./PageSections";
import { RichText } from "./RichText";

// The essays page's own sample: an original short essay draft written for this
// page (the sheet's credit note releases it as CC0), so "use sample text"
// checks the same register the visitor is about to paste. It deliberately
// mixes formulaic essay moves — "Moreover, it is important to note…",
// template conclusion lines — with concrete historical sentences, which is
// exactly the mix the limits section below says produces mixed marks.
const ESSAY_SAMPLE =
  "The Industrial Revolution redrew the map of English work more thoroughly than any war of the century. Factories concentrated labour in towns whose populations doubled within a generation, and the rhythm of the workshop gave way to the rhythm of the shift. Moreover, it is important to note that these changes were neither uniform nor uncontested. Hand-loom weavers, whose wages fell by roughly half between 1800 and 1830, organised petitions that Parliament debated for years. In conclusion, the Industrial Revolution transformed not only how people worked but also where and with whom they lived. Overall, this essay has argued that the machine's true legacy lies in the shape of daily life rather than in any single invention. Finally, further research is needed to confirm how far these effects reached beyond the textile districts.";

const figures: Record<string, SectionFigure> = {
  "direct-answer": {
    src: "/images/marked-draft.png",
    alt: "A printed essay draft being marked with a highlighter, the way a flagged sentence stands out in a report",
    caption:
      "A flagged essay reads like a marked-up page: the number is the overall estimate, the flags are the sentences you act on. Photo: kaboompics via Pexels.",
  },
};

/**
 * /ai-detector-for-essays/ — a landing page whose job is to score an essay
 * draft, so the working sheet is on this page: preset for an essay paste,
 * with an essay-register sample. The result is the margin, not a second
 * tool. Sections below the sheet stay a guide to the routine.
 */
export function AiDetectorForEssaysPage({ route, config, content }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  return (
    <>
      <SiteHeader config={config} currentPath="/ai-detector-for-essays/" />
      <main id="main">
        <section className="tool-first" id="draft-check">
          <div className="page-inner">
            <h1>{content.h1}</h1>
            <DraftSheet
              t={t}
              mode="both"
              placeholder={t.draftPlaceholderEssays}
              sample={ESSAY_SAMPLE}
              salesOpen={config.publicSalesAllowed === true}
            />
            <RichText className="lede lede-under" text={content.heroText} />
          </div>
        </section>
        <PageSections content={content} toolHref="#draft-check" toolLabel={t.checkAgain} figures={figures} />
        <div className="page-inner">
          <p className="ss-hint">
            Handing in a PDF or DOCX rather than pasted text?{" "}
            <Link href="/ai-detector-for-pdf-docx/">check the exported document itself</Link> on the file detector page.
          </p>
        </div>
        {route.lastModified ? (
          <div className="page-inner">
            <p className="ss-hint">
              <time dateTime={route.lastModified}>
                {formatMessage(t.lastUpdated, { date: formatLastUpdated(route.lastModified, config.language) })}
              </time>
            </p>
          </div>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
