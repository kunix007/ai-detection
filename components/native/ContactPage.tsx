import { Container, Section, Closing } from "../Layout";
import { PageShell } from "../site/SiteChrome";
import { SiteStyles } from "./site-styles";
import { CopySections, FaqList, RichText, type DocFaq, type DocSection } from "./PageSections";
import ContactForm from "./ContactForm";
import { uiStringsFor } from "../../lib/ui-strings";

type ContactContent = {
  h1?: string;
  heroText?: string;
  sections?: DocSection[];
  faq?: DocFaq[];
};

/**
 * Contact: the form is the page, set on the sheet, with what to include beside it so a first message already
 * carries the facts a person needs to answer it.
 */
export default function ContactPage({ content, config }: { content: unknown; config: unknown }) {
  const doc = content as ContactContent;
  const chrome = config as Parameters<typeof PageShell>[0]["config"];
  const language = (config as { language?: string })?.language ?? "en";
  const t = uiStringsFor(language);
  return (
    <PageShell config={chrome} language={language} current="/contact/">
      <SiteStyles />
      <main id="main">
        <Container>
          <div className="page-head">
            <h1>{doc.h1}</h1>
            {doc.heroText ? <p className="lede">{doc.heroText}</p> : null}
          </div>
        </Container>
        <Section id="message" title="Write to us" aside={
          <div className="contact-aside">
            <h2>A message gets a faster answer with</h2>
            <ul>
              <li>The text you pasted, or a short excerpt of it.</li>
              <li>The overall percentage and the sentences that were flagged.</li>
              <li>The plan you are on, if the question is about a saved report.</li>
            </ul>
            <p>Nothing automated answers first: a person reads the message and replies to the address you give.</p>
          </div>
        }>
          <ContactForm t={t} />
        </Section>
        <CopySections sections={doc.sections} />
        {doc.faq?.length ? (
          <Section id="contact-questions" title="Before you write">
            <FaqList faq={doc.faq} />
          </Section>
        ) : null}
        <Closing
          id="contact-closing"
          title="Already have a draft in mind?"
          line={<RichText text="Run it through the checker, then send the result with your question." />}
          action={<a className="back-to-tool" href="/#tool">Check a draft first</a>}
        />
      </main>
    </PageShell>
  );
}
