import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { PageSections } from "./PageSections";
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
        <section className="plan-grid" aria-label={content.h1}>
          {PLANS.map((plan) => (
            <article key={plan.id} className={plan.recommended ? "plan recommended" : "plan"}>
              <h2>{plan.name}</h2>
              <p className="plan-price">{plan.price}</p>
              <p>{plan.detail}</p>
              {plan.id === "free" ? (
                <a className="text-action" href="/free-ai-detector/">Check a draft free</a>
              ) : (
                <p className="coming-soon">Coming soon</p>
              )}
            </article>
          ))}
        </section>
        <PageSections content={content} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
