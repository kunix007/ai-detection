import { Container, Section, Closing } from "../Layout";
import { PageShell } from "../site/SiteChrome";
import { SiteStyles } from "./site-styles";
import { CopySections, FaqList, RichText, type DocFaq, type DocSection } from "./PageSections";
import Detector from "./Detector";
import { uiStringsFor } from "../../lib/ui-strings";

type HomeContent = {
  h1?: string;
  heroText?: string;
  sections?: DocSection[];
  faq?: DocFaq[];
};

/** The one sentence that stands between the headline and the tool: the first sentence of the approved lede. */
function firstSentence(text?: string): string | undefined {
  if (!text) return undefined;
  const cut = text.search(/\.\s/);
  return cut > 40 ? text.slice(0, cut + 1) : text;
}

function restOfText(text?: string): string | undefined {
  if (!text) return undefined;
  const cut = text.search(/\.\s/);
  return cut > 40 ? text.slice(cut + 2) : undefined;
}

/**
 * The home page: the checker is the page. The headline and one sentence name what comes back, the sheet below
 * them is the tool itself, and the copy under it answers what the score means before the questions start.
 */
export default function HomePage({ content, config }: { content: unknown; config: unknown }) {
  const doc = content as HomeContent;
  const chrome = config as Parameters<typeof PageShell>[0]["config"];
  const language = (config as { language?: string })?.language ?? "en";
  const t = uiStringsFor(language);
  const note = restOfText(doc.heroText);
  return (
    <PageShell config={chrome} language={language} skipHref="#tool" current="/">
      <SiteStyles />
      <main id="main">
        <Container>
          <div className="hero">
            <h1>{doc.h1}</h1>
            <p className="hero-lede">{firstSentence(doc.heroText)}</p>
          </div>
          <div className="tool-slot" id="tool">
            <Detector t={t} defaultText="" />
            {note ? <p className="tool-note"><RichText text={note} /></p> : null}
          </div>
        </Container>
        <CopySections sections={doc.sections} />
        {doc.faq?.length ? (
          <Section id="questions" title="Questions the score raises">
            <FaqList faq={doc.faq} />
          </Section>
        ) : null}
        <Closing
          id="check-again"
          title="Check the draft in front of you"
          line={<RichText text="Paste it into the sheet above and the score arrives on the same screen." />}
          action={<a className="back-to-tool" href="#tool">{t.toolStart}</a>}
        />
      </main>
    </PageShell>
  );
}
