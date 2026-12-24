import type { NativeRouteProps } from "./registry";
import { formatLastUpdated, formatMessage, uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { PageSections } from "./PageSections";
import { RichText } from "./RichText";

/** /about/ — a plain content page in the same family as the other inner pages. */
export function AboutPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const cta = content.ctas?.[0];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="page-main about-page">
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
        {route.lastModified ? (
          <p className="ss-hint">
            <time dateTime={route.lastModified}>
              {formatMessage(t.lastUpdated, { date: formatLastUpdated(route.lastModified, config.language) })}
            </time>
          </p>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
