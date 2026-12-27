import type { NativeRouteProps } from "./registry";
import { formatLastUpdated, formatMessage, uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { PageSections } from "./PageSections";
import { RichText } from "./RichText";

/**
 * /turnitin-ai-detector/ — a guide page in the same family as /about/: the
 * same header, footer, type and section components, no tool of its own. Its
 * job is to answer the self-check question and hand the reader to the
 * browser-based detector, which the frozen copy already does in its body and
 * closing action.
 */
export function TurnitinAiDetectorPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const cta = content.ctas?.[0];
  return (
    <>
      <SiteHeader config={config} currentPath="/turnitin-ai-detector/" />
      <main id="main" className="page-main about-page">
        <header className="page-intro">
          <h1>{content.h1}</h1>
          {content.heroHint ? <p className="ss-hint">{content.heroHint}</p> : null}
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
