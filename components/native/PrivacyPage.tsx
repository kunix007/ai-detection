import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { LegalSections } from "./LegalSections";
import { InlineText } from "./blocks";
import { uiStringsFor } from "@/lib/ui-strings";

export default function PrivacyPage({ route, content, config }: NativeRouteProps) {
  const s = uiStringsFor(config.language);
  return <><a className="skip-link" href="#main">{s.skipToContent}</a><SiteHeader config={config} route={route} language={config.language} /><main id="main"><div className="ss-band legal-page"><div className="container legal-layout"><header className="legal-head"><h1>{content.h1}</h1><p><InlineText text={content.heroText} /></p></header><LegalSections sections={content.sections} /><a className="legal-tool-link" href="/#check">{content.ctas?.[0]?.label ?? s.reportCta}</a></div></div></main><SiteFooter config={config} language={config.language} /></>;
}
