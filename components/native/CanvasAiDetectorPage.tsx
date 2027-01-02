import type { NativeRouteProps } from "./registry";
import Link from "next/link";
import { formatLastUpdated, formatMessage, uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { PageSections } from "./PageSections";
import { RichText } from "./RichText";

/**
 * /canvas-ai-detector/ — a guide page in the /turnitin-ai-detector/ family:
 * how Canvas reports AI writing (through the Turnitin integration), what the
 * percentage means and who sees it. No tool of its own — the closing action
 * opens the site's real browser check by name.
 */
export function CanvasAiDetectorPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const cta = content.ctas?.[0];
  return (
    <>
      <SiteHeader config={config} currentPath="/canvas-ai-detector/" />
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
        <p className="ss-hint">
          Checking writing that is yours rather than a platform report? The{" "}
          <Link href="/free-ai-detector/">free browser AI detector</Link> scores pasted text sentence by sentence on
          your own device, and the <Link href="/ai-detector-for-pdf-docx/">PDF &amp; DOCX detector</Link> takes the
          saved file the same way.
        </p>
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
