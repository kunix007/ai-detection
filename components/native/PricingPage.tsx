import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { PageSections } from "./PageSections";
import { ResultsCount } from "./ResultsCount";
import { RichText } from "./RichText";

const PLANS = [
  { id: "free", name: "Free", price: "$0", detail: "No account. The estimate stays on this visit.", recommended: false },
  { id: "plus", name: "Plus", price: "$9", detail: "Saved checks for a teacher who wants last week still there.", recommended: true },
  { id: "pro", name: "Pro", price: "$19", detail: "A year's history and larger batches for a department.", recommended: false },
  { id: "semester", name: "Semester", price: "$19", detail: "One term of Plus-level saving, paid once.", recommended: false },
];

export function PricingPage({ content, config }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} />
      <main className="page-main pricing-page">
        <header className="page-intro">
          <h1>{content.h1}</h1>
          {content.heroText ? <RichText className="lede" text={content.heroText} /> : null}
        </header>
        <section className="plans" aria-label={content.h1}>
          {PLANS.map((plan) => (
            <article key={plan.id} className={plan.recommended ? "plan plan--featured" : "plan"}>
              <h2 className="plan-name">{plan.name}</h2>
              <p className="plan-price">{plan.price}</p>
              <p className="plan-says">{plan.detail}</p>
              {plan.id === "free" ? (
                <a className="plan-link" href="/free-ai-detector/">
                  Check a draft free
                </a>
              ) : (
                <p className="plan-state">Coming soon</p>
              )}
            </article>
          ))}
        </section>
        {content.offerNotes?.results ? (
          <ResultsCount
            one={content.offerNotes.results.one}
            many={content.offerNotes.results.many}
            none={content.offerNotes.results.none}
          />
        ) : null}
        {content.offerNotes?.cancel ? <RichText className="plan-note" text={content.offerNotes.cancel} /> : null}
        <PageSections content={content} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
