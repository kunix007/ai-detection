import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { PageSections } from "./PageSections";
import { ResultsCount } from "./ResultsCount";
import { RichText } from "./RichText";
import { siteConfig } from "../../lib/site-config";

/** One plan card. `href`/`button` are the checkout link the contract's entry offer uses once sales open. */
type PlanView = {
  id: string;
  name: string;
  price: string;
  period: string;
  detail: string;
  recommended: boolean;
  href?: string;
  button?: string;
};

// The pricing contract's real numbers: Free keeps nothing, Plus and Semester
// save 60 checks a month (5 files at a time, 120 days), Pro saves 300
// (30 files, 365 days). Semester is $19 once and does not renew.
const PLANS: PlanView[] = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    period: "no account needed",
    detail: "No account. Results stay on this visit and no history is kept.",
    recommended: false,
  },
  {
    id: "plus",
    name: "Plus",
    price: "$9",
    period: "a month",
    detail: "60 saved checks a month, 5 files at a time, kept 120 days.",
    recommended: true,
    href: "/api/pay/checkout?plan=plus",
    button: "Get Plus — $9/month",
  },
  {
    id: "pro",
    name: "Pro",
    price: "$19",
    period: "a month",
    detail: "300 saved checks a month, 30 files at a time, kept 365 days.",
    recommended: false,
    href: "/api/pay/checkout?plan=pro",
    button: "Get Pro — $19/month",
  },
  {
    id: "semester",
    name: "Semester",
    price: "$19",
    period: "once",
    detail: "Plus-level saving for one term: 60 checks a month, 5 files at a time, kept 120 days. Does not renew.",
    recommended: false,
    href: "/api/pay/checkout?plan=semester",
    button: "Get Semester — $19 once",
  },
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
              <p className="plan-period">{plan.period}</p>
              <p className="plan-says">{plan.detail}</p>
              {plan.id === "free" ? (
                <a className="plan-link" href="/free-ai-detector/">
                  Check a draft free
                </a>
              ) : siteConfig.publicSalesAllowed === true && plan.button && plan.href ? (
                // Sales open: every paid button leads with its price, the contract's entry offer.
                <a className="plan-link" href={plan.href} rel="nofollow">
                  {plan.button}
                </a>
              ) : (
                // Free-first launch: no checkout control is rendered while sales are closed.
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
