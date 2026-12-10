"use client";

import { useState } from "react";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Container, Section, Cards } from "@/components/Layout";
import type { NativeRouteProps } from "@/components/native/registry";
import { renderCopy } from "./copy";

const MONTHLY = [
  { id: "pro_monthly", name: "Pro", price: "$4.99", note: "first month, then $9.99/month", was: "$9.99", lead: true },
  { id: "team_monthly", name: "Team", price: "$19.99", note: "a month", was: "", lead: false },
];
const YEARLY = [
  { id: "pro_yearly", name: "Pro yearly", price: "$8.25", note: "a month, billed $99 yearly", was: "", lead: true },
  { id: "team_yearly", name: "Team yearly", price: "$16.58", note: "a month, billed $199 yearly", was: "", lead: false },
];

export function PricingPage({ content, config, route }: NativeRouteProps) {
  const [yearly, setYearly] = useState(false);
  const sections = content.sections ?? [];
  const plans = sections.find((s) => s.id === "plans");
  const comparison = sections.find((s) => s.id === "comparison");
  const trust = sections.find((s) => s.id === "trust");
  const faqSection = sections.find((s) => s.id === "faq");
  const shown = yearly ? YEARLY : MONTHLY;
  void shown;

  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main className="page-main">
        <Container>
          <header className="page-head">
            <h1>{content.h1}</h1>
            {content.heroText ? <p className="lede">{renderCopy(content.heroText)}</p> : null}
          </header>
        </Container>
        <Section id="plans" title={plans?.title ?? "Plans"}>
          {plans?.body ? <p>{plans.body}</p> : null}
          <div className="plans" data-billing={yearly ? "yearly" : "monthly"}>
            <div className="bill-toggle" role="group" aria-label="Billing period">
              <button type="button" className={yearly ? "" : "is-on"} aria-pressed={!yearly} onClick={() => setYearly(false)}>
                {plans?.steps?.[0]?.title ?? "Monthly"}
              </button>
              <button type="button" className={yearly ? "is-on" : ""} aria-pressed={yearly} onClick={() => setYearly(true)}>
                {plans?.steps?.[1]?.title ?? "Yearly"}
              </button>
            </div>
            <div className="plan-grid">
              <article className="tier free">
                <h3>Free</h3>
                <strong className="price">$0</strong>
                <p>{plans?.items?.[0]?.body}</p>
                <a className="plan-cta" href="/">Start free, no account</a>
              </article>
              {MONTHLY.map((plan) => (
                <article key={plan.id} className={plan.lead ? "tier is-lead" : "tier"} hidden={yearly}>
                  <h3>{plan.name}</h3>
                  {plan.was ? <span className="was">{plan.was}</span> : null}
                  <strong className="price">{plan.price}</strong>
                  <p>{plan.note}</p>
                  <a className="plan-cta" href={`/api/pay/checkout?plan=${plan.id}`} data-shipsite-checkout data-product={plan.id}>
                    Start {plan.name}
                  </a>
                </article>
              ))}
              {YEARLY.map((plan) => (
                <article key={plan.id} className={plan.lead ? "tier is-lead" : "tier"} hidden={!yearly}>
                  <h3>{plan.name}</h3>
                  <strong className="price">{plan.price}</strong>
                  <p>{plan.note}</p>
                  <a className="plan-cta" href={`/api/pay/checkout?plan=${plan.id}`} data-shipsite-checkout data-product={plan.id}>
                    Start {plan.name}
                  </a>
                </article>
              ))}
            </div>
            <div hidden>
              {YEARLY.concat(MONTHLY).map((plan) => (
                <a key={`all-${plan.id}`} href={`/api/pay/checkout?plan=${plan.id}`} data-shipsite-checkout data-product={plan.id}>
                  Start {plan.name}
                </a>
              ))}
            </div>
          </div>
        </Section>
        {comparison?.table ? (
          <Section id="comparison" title={comparison.title}>
            {comparison.body ? <p>{comparison.body}</p> : null}
            <table className="price-table">
              <caption>
                {comparison.table.caption}
                {comparison.table.lastCheckedAt ? (
                  <> · checked <time dateTime={comparison.table.lastCheckedAt}>{comparison.table.lastCheckedAt}</time></>
                ) : null}
              </caption>
              <thead>
                <tr>{comparison.table.columns.map((col) => <th key={col}>{col}</th>)}</tr>
              </thead>
              <tbody>
                {comparison.table.rows.map((row) => (
                  <tr key={row.cells[0]}>{row.cells.map((cell) => <td key={cell}>{cell}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </Section>
        ) : null}
        {trust ? (
          <Section id="trust" title={trust.title}>
            {trust.body ? <p>{trust.body}</p> : null}
          </Section>
        ) : null}
        {faqSection ? (
          <Section id="faq" title={faqSection.title}>
            {faqSection.body ? <p>{faqSection.body}</p> : null}
            <div className="faq">
              {(content.faq ?? []).map((item) => (
                <div key={item.question}>
                  <h3>{item.question}</h3>
                  <p>{renderCopy(item.answer)}</p>
                </div>
              ))}
            </div>
          </Section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
