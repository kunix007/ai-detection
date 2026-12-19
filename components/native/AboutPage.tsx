import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { PageSections } from "./PageSections";
import { RichText } from "./RichText";

/** /about/ — a plain content page in the same family as the other inner pages. */
export function AboutPage({ content, config }: NativeRouteProps) {
  const cta = content.ctas?.[0];
  return (
    <>
      <SiteHeader config={config} />
      <main className="page-main about-page">
        <header className="page-intro">
          <h1>{content.h1}</h1>
          {content.heroText ? (
            <RichText as="p" className="lede" text={content.heroText} />
          ) : null}
          {cta ? (
            <p className="back-to-tool">
              <a className="closing-action" href={cta.href}>
                {cta.label}
              </a>
            </p>
          ) : null}
        </header>
        <PageSections content={content} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
