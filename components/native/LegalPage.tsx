import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Container, Section, Points } from "@/components/Layout";
import type { NativeRouteProps } from "@/components/native/registry";
import { renderCopy } from "./copy";

export function LegalPage({ content, config, route }: NativeRouteProps) {
  const sections = content.sections ?? [];
  const faq = content.faq ?? [];
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main" className="page-main">
        <Container>
          <header className="page-head">
            <h1 className="text-display">{content.h1}</h1>
            {content.heroText ? <p className="lede">{renderCopy(content.heroText)}</p> : null}
          </header>
        {sections.map((section) => (
          <Section key={section.id} id={section.id} title={section.title}>
            {section.body ? <p>{renderCopy(section.body)}</p> : null}
            {section.items?.length ? (
              <Points items={section.items.map((item) => ({ title: item.title, body: renderCopy(item.body ?? "") }))} />
            ) : null}
          </Section>
        ))}
        {faq.length ? (
          <Section id="faq" title="Questions">
            <div className="faq">
              {faq.map((item) => (
                <div key={item.question}>
                  <h3>{item.question}</h3>
                  <p>{renderCopy(item.answer)}</p>
                </div>
              ))}
            </div>
          </Section>
        ) : null}
        </Container>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
