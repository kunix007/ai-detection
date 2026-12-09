import { Container, Section, Closing } from "../Layout";
import { PageShell } from "../site/SiteChrome";
import { SiteStyles } from "./site-styles";
import { CopySection, FaqList, RichText, type DocFaq, type DocSection } from "./PageSections";

type PricingContent = {
  h1?: string;
  heroText?: string;
  sections?: DocSection[];
  faq?: DocFaq[];
};

/**
 * Pricing: the free column first, then what the paid plans add, side by side and scannable, then the table of
 * differences. Sales are paused, so no plan carries a buy button: the page says what a plan costs and what it
 * gives, and the free checker above is the one way in.
 */
export default function PricingPage({ content, config }: { content: unknown; config: unknown }) {
  const doc = content as PricingContent;
  const chrome = config as Parameters<typeof PageShell>[0]["config"];
  const language = (config as { language?: string })?.language ?? "en";
  return (
    <PageShell config={chrome} language={language} current="/pricing/">
      <SiteStyles />
      <main id="main">
        <Container>
          <div className="page-head">
            <h1>{doc.h1}</h1>
            {doc.heroText ? <p className="lede">{doc.heroText}</p> : null}
          </div>
        </Container>
        {(doc.sections ?? []).map((section, index) =>
          section.id === "faq" ? (
            <Section
              key="faq"
              id="faq"
              title={section.title}
              lead={section.body ? <RichText text={section.body} /> : undefined}
            >
              <FaqList faq={doc.faq} />
            </Section>
          ) : (
            <CopySection key={section.id ?? index} section={section} />
          ),
        )}
        <Closing
          id="check-free"
          title="The check itself is free"
          line={<RichText text="Run your draft through the checker first; the plans only keep and export what it finds." />}
          action={<a className="back-to-tool" href="/#tool">Check a draft free</a>}
        />
      </main>
    </PageShell>
  );
}
