import type { ReactNode } from "react";
import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { PageFaq } from "./PageSections";
import { RichText } from "./RichText";

/** The shared shell of a reading page: chrome, heading, its frozen sections
 *  (rendered by the page itself, in content order) and the questions after. */
export function LegalPage({
  content,
  config,
  children,
}: NativeRouteProps & { children: ReactNode }) {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page-main legal-page">
        <header className="page-intro">
          <h1>{content.h1}</h1>
          {content.heroText ? <RichText className="lede" text={content.heroText} /> : null}
        </header>
        <section className="copy-band" aria-label={content.h1}>
          <div className="page-inner">
            <article className="copy-stack">
              {children}
              <PageFaq content={content} />
            </article>
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
