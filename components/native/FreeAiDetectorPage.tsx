import type { SiteConfig } from "../../lib/site-config";
import type { PageContent } from "../../lib/content";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { DraftSheet } from "./DraftSheet";
import { PageSections, type SectionFigure } from "./PageSections";
import { RichText } from "./RichText";

const figures: Record<string, SectionFigure> = {
  "how-it-runs-locally": {
    src: "/images/laptop-evening.png",
    alt: "An open laptop on a wooden table in dim evening light, a printed magazine lying beside it.",
    caption:
      "The scoring runs inside this browser tab — the draft never leaves your machine, whatever the hour.",
  },
};

export function FreeAiDetectorPage({ config, content }: { config: SiteConfig; content: PageContent }) {
  const t = uiStringsFor(config.language);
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
      </main>
      <SiteFooter config={config} />
    </>
  );
}
