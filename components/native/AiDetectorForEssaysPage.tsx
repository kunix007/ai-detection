import type { NativeRouteProps } from "./registry";
import Link from "next/link";
import { formatLastUpdated, formatMessage, uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { PageSections } from "./PageSections";
import { RichText } from "./RichText";

/**
 * /ai-detector-for-essays/ — a guide page in the same family as
 * /turnitin-ai-detector/ and /about/: the same header, footer, type and
 * section components, no tool of its own. Its job is to walk an essay check
 * step by step and hand the reader to the browser-based detector, which the
 * frozen copy already does in its body and closing action.
 */
export function AiDetectorForEssaysPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const cta = content.ctas?.[0];
  return (
    <>
      <SiteHeader config={config} currentPath="/ai-detector-for-essays/" />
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
        <div className="page-inner">
          <p className="ss-hint">
            Handing in a PDF or DOCX rather than pasted text?{" "}
            <Link href="/ai-detector-for-pdf-docx/">check the exported document itself</Link> on the file detector page.
          </p>
        </div>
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
