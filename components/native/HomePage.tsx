import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { DraftCheck } from "@/components/native/DraftCheck";
import { renderCopy } from "@/components/native/copy";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "@/components/native/registry";

export function HomePage({ content, config, route }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main className="home">
        <header className="home-head">
          <h1>{content.h1}</h1>
          <p className="lede">{renderCopy(content.heroText ?? "")}</p>
        </header>
        <DraftCheck t={t} />
      </main>
      <div className="prose">
        {sections.map((section) => (
          <section key={section.id} id={section.id}>
            <h2>{section.title}</h2>
            {section.body ? <p>{renderCopy(section.body)}</p> : null}
            {section.steps ? (
              <ol className="steps">
                {section.steps.map((step) => (
                  <li key={step.title}>
                    <h3>{step.title}</h3>
                    <p>{renderCopy(step.body ?? "")}</p>
                  </li>
                ))}
              </ol>
            ) : null}
            {section.items ? (
              <ul className="items">
                {section.items.map((item) => (
                  <li key={item.title}>
                    <h3>{item.title}</h3>
                    <p>{renderCopy(item.body ?? "")}</p>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
        <p>
          <a className="back" href="#draft-check">
            {t.checkReady}
          </a>
        </p>
      </div>
      <SiteFooter config={config} />
    </>
  );
}
