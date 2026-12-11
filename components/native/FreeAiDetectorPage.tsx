// The free AI detector page: unmistakably the same site and the same working
// sheet as the home, preset with a real human sample so the no-cap story is
// visible in the count line, then the page's own sections in the approved
// order, ending back at the tool.

import Link from "next/link";
import type { ReactNode } from "react";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import DetectorTool from "@/components/native/DetectorTool";
import {
  FaqBlock,
  SectionBlock,
  InlineText,
  type ImageRef,
  type PageSection,
} from "@/components/native/blocks";
import { FREE_PAGE_PRESET_ID, SAMPLE_TEXTS } from "@/lib/sample-texts";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "@/components/native/registry";

type Cta = { label: string; href: string; primary: boolean };
type FreeContent = {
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

export default function FreeAiDetectorPage({ route, content, config }: PageProps): ReactNode {
  const c = content as unknown as FreeContent;
  const s = uiStringsFor(config.language);
  const preset =
    SAMPLE_TEXTS.find((sample) => sample.id === FREE_PAGE_PRESET_ID) ?? SAMPLE_TEXTS[0];
  const closing = { label: c.ctas[0].label, href: "#check" };

  return (
    <>
      <a className="skip-link" href="#main">{s.skipToContent}</a>
      <SiteHeader config={config} route={route} />
      <main id="main">
        <section className="ss-hero ss-lines">
          <div className="ss-hero-head">
            <div className="hero-head">
              <h1>{c.h1}</h1>
              <p className="hero-lead">
                <InlineText text={c.heroText} />
              </p>
            </div>
          </div>
          <div className="ss-hero-tool">
            <DetectorTool s={s} withFiles presetText={preset.text} presetCredit={preset.credit} />
          </div>
        </section>
        {c.sections.map((section, index) => (
          <SectionBlock
            key={section.id}
            section={
              index === 0 && c.hero ? { ...section, image: c.hero } : section
            }
            closingAction={index === c.sections.length - 1 ? closing : undefined}
          />
        ))}
        <FaqBlock faq={c.faq} heading={s.faqHeading} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
