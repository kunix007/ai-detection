import type { SiteConfig } from "../../lib/site-config";
import type { PageContent } from "../../lib/content";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { DraftSheet } from "./DraftSheet";
import { PageSections } from "./PageSections";
import { RichText } from "./RichText";

export function FreeAiDetectorPage({ config, content }: { config: SiteConfig; content: PageContent }) {
  const t = uiStringsFor(config.language);
  return (
    <>
      <SiteHeader config={config} currentPath="/free-ai-detector/" />
      <main id="main">
        <section className="tool-first" id="draft-check">
          <div className="page-inner">
            <h1>{content.h1}</h1>
            <RichText className="lede" text={content.heroText} />
            <DraftSheet t={t} mode="both" toolId="draft-check" />
          </div>
        </section>
        <PageSections content={content} toolHref="#draft-check" toolLabel={t.checkAgain} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
