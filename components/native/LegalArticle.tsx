import type { ReactNode } from "react";
import { Container, Section } from "../Layout";
import { PageShell } from "../site/SiteChrome";
import { SiteStyles } from "./site-styles";
import { FaqList, RichText, type DocFaq, type DocSection } from "./PageSections";

export type LegalDoc = {
  h1?: string;
  heroText?: string;
  sections?: DocSection[];
  faq?: DocFaq[];
  updatedAt?: string;
};

/**
 * A legal page reads as one document: its title and the date it was last changed, then the clauses in order,
 * each headed and set at reading width, with the questions the document raises at the end.
 */
export function LegalArticle({ content, config, path, languageHint }: { content: unknown; config: unknown; path: string; languageHint?: string }) {
  const doc = content as LegalDoc;
  const chrome = config as Parameters<typeof PageShell>[0]["config"];
  const language = languageHint ?? (config as { language?: string })?.language ?? "en";
  const updated = doc.updatedAt ? new Date(doc.updatedAt) : null;
  return (
    <PageShell config={chrome} language={language} current={path}>
      <SiteStyles />
      <main id="main" className="legal-page">
        <Container>
          <header className="legal-head">
            <h1>{doc.h1}</h1>
            {doc.heroText ? <p>{doc.heroText}</p> : null}
            {updated && !Number.isNaN(updated.getTime()) ? (
              <p className="legal-updated">
                Last updated <time dateTime={doc.updatedAt}>{updated.toISOString().slice(0, 10)}</time>
              </p>
            ) : null}
          </header>
        </Container>
        {(doc.sections ?? []).map((section, index) => (
          <Section
            key={section.id ?? index}
            id={section.id}
            title={section.title}
            lead={section.body ? <RichText text={section.body} /> : undefined}
          >
            {section.items?.length ? (
              <ul className="ss-points" data-columns="1">
                {section.items.map((item, itemIndex) => (
                  <li key={itemIndex}>
                    <div className="ss-point">
                      {item.title ? <strong className="ss-point-title">{item.title}</strong> : null}
                      <span><RichText text={item.text ?? item.body} /></span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
          </Section>
        ))}
        {doc.faq?.length ? (
          <Section id="legal-questions" title="Questions this document raises">
            <FaqList faq={doc.faq} />
          </Section>
        ) : null}
        <Section id="legal-tool" title="Back to the checker" band>
          <p className="note">
            Every clause here describes the checker on the <a href="/#tool">home page</a>: paste a draft, read the
            score on your own screen, and nothing is stored unless a saved report was asked for.
          </p>
          <div>
            <a className="back-to-tool" href="/#tool">Check a draft</a>
          </div>
        </Section>
        <div aria-hidden="true">{null as ReactNode}</div>
      </main>
    </PageShell>
  );
}
