// The home page, composed from the approved comp: the indigo field carries
// the headline and the checker sheet (the whole first screen), then the
// page's sections run on warm bands in the approved order, ending back at
// the tool.

import Link from "next/link";
import type { ReactNode } from "react";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import DetectorTool from "@/components/native/DetectorTool";
import AccuracySections from "@/components/native/AccuracySections";
import ToolPressBeacon from "@/components/native/ToolPressBeacon";
import { FaqBlock, SectionBlock, InlineText, type ImageRef, type PageSection } from "@/components/native/blocks";
import { DEFAULT_PRESET_TEXT } from "@/lib/sample-texts";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "@/components/native/registry";

type Cta = { label: string; href: string; primary: boolean };
type HomeContent = {
  title: string;
  description: string;
  h1: string;
  heroText: string;
  ctas: Cta[];
  sections: PageSection[];
  faq: { question: string; answer: string }[];
  hero?: ImageRef;
  schema?: unknown;
};

type PageProps = NativeRouteProps;

export default function HomePage({ route, content, config }: PageProps): ReactNode {
  const c = content as unknown as HomeContent;
  const s = uiStringsFor(config.language);
  const closing = { label: c.ctas[0].label, href: "#check" };

  return (
    <>
      <a className="skip-link" href="#main">{s.skipToContent}</a>
      <SiteHeader config={config} route={route} />
      <main id="main">
        <section className="ss-hero ss-lines">
          <div className="ss-hero-head">
            <h1>{c.h1}</h1>
            <p className="hero-lead">
              <InlineText text={c.heroText} />
            </p>
          </div>
          <div className="ss-hero-tool">
            <ToolPressBeacon />
            <DetectorTool s={s} withFiles presetText={DEFAULT_PRESET_TEXT} />
          </div>
        </section>
        <AccuracySections />
        {c.sections.map((section, index) => (
          <SectionBlock
            key={section.id}
            section={section}
            closingAction={index === c.sections.length - 1 ? closing : undefined}
          />
        ))}
        <FaqBlock faq={c.faq} heading={s.faqHeading} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
